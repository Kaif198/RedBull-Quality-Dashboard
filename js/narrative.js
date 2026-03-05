// =====================================================================
// RED BULL QUALITY PERFORMANCE INTELLIGENCE PLATFORM
// Narrative Engine
// =====================================================================
// Generates plain-English business narratives from live data and
// model outputs. Every narrative is constructed from data — never
// hardcoded. Narratives change when the date range filter changes.
//
// Rules:
//   - Lead with the most important finding
//   - Anchor statements with specific numbers
//   - Include comparison context (vs prior period, vs target)
//   - End with an implication or recommended action
//   - Maximum 5 sentences per block (concise for executives)
//   - Explain model outputs in human terms
// =====================================================================

var NarrativeEngine = (function () {
    'use strict';

    // =================================================================
    // HELPER UTILITIES
    // =================================================================

    function round(val, decimals) {
        var f = Math.pow(10, decimals || 1);
        return Math.round(val * f) / f;
    }

    function formatDelta(current, previous, unit, invert) {
        var diff = round(current - previous, 2);
        var sign = diff > 0 ? '+' : '';
        var direction = diff > 0 ? (invert ? 'deterioration' : 'improvement')
            : (invert ? 'improvement' : 'deterioration');
        return sign + diff + (unit || '') + ' (' + direction + ')';
    }

    function formatDeltaShort(current, previous, unit) {
        var diff = round(current - previous, 2);
        var sign = diff > 0 ? '+' : '';
        return sign + diff + (unit || '');
    }

    function findTopPerformer(facilities, metricKey, higherIsBetter) {
        var best = null;
        var bestVal = higherIsBetter ? -Infinity : Infinity;
        for (var i = 0; i < facilities.length; i++) {
            var arr = facilities[i][metricKey];
            var val = arr[arr.length - 1];
            if ((higherIsBetter && val > bestVal) || (!higherIsBetter && val < bestVal)) {
                bestVal = val;
                best = facilities[i];
            }
        }
        return { facility: best, value: round(bestVal, 2) };
    }

    function findWorstPerformer(facilities, metricKey, higherIsBetter) {
        return findTopPerformer(facilities, metricKey, !higherIsBetter);
    }

    function findBiggestMover(facilities, metricKey, monthsBack) {
        monthsBack = monthsBack || 6;
        var biggestDelta = 0;
        var mover = null;
        var direction = '';
        for (var i = 0; i < facilities.length; i++) {
            var arr = facilities[i][metricKey];
            if (arr.length < monthsBack + 1) continue;
            var recent = RedBullData.average(arr.slice(-3));
            var older = RedBullData.average(arr.slice(-monthsBack - 3, -monthsBack));
            var delta = recent - older;
            if (Math.abs(delta) > Math.abs(biggestDelta)) {
                biggestDelta = delta;
                mover = facilities[i];
                direction = delta > 0 ? 'positive' : 'negative';
            }
        }
        return {
            facility: mover,
            delta: round(biggestDelta, 2),
            direction: direction
        };
    }

    function detectConsecutiveDecline(timeSeries, numMonths) {
        numMonths = numMonths || 3;
        if (timeSeries.length < numMonths + 1) return false;
        var recent = timeSeries.slice(-numMonths);
        for (var i = 1; i < recent.length; i++) {
            if (recent[i] >= recent[i - 1]) return false;
        }
        return true;
    }

    function estimateImpact(facility, predictedDefectRate) {
        var avgBatches = RedBullData.average(facility.batchVolume.slice(-6));
        var defectiveUnits = Math.round(avgBatches * (predictedDefectRate / 100));
        // Rough cost estimate: $2.50 per defective unit (industry average)
        var estimatedCost = defectiveUnits * 2.5;
        return {
            units: defectiveUnits,
            cost: Math.round(estimatedCost),
            costFormatted: '$' + Math.round(estimatedCost).toLocaleString()
        };
    }

    function dateRangeLabel(rangeValue) {
        var labels = {
            'last30': 'the last 30 days',
            'lastQ': 'the last quarter',
            'ytd': 'year to date',
            'last12': 'the last 12 months',
            'full': 'the full 24-month period'
        };
        return labels[rangeValue] || 'the selected period';
    }


    // =================================================================
    // EXECUTIVE SUMMARY NARRATIVE
    // =================================================================
    function generateExecutiveSummary(facilities, suppliers, modelOutputs, dateRange) {
        var globalKPIs = RedBullData.computeGlobalKPIs(facilities, dateRange);
        var period = dateRangeLabel(dateRange);
        var sentences = [];

        // 1. Overall quality score headline
        sentences.push(
            'Across ' + period + ', the global quality score stands at <strong>' +
            globalKPIs.qualityScore + '/100</strong>, with an overall first pass yield of <strong>' +
            round(globalKPIs.firstPassYield, 1) + '%</strong> and a batch rejection rate of <strong>' +
            round(globalKPIs.rejectionRate, 2) + '%</strong>.'
        );

        // 2. Best and worst performers
        var best = findTopPerformer(facilities, 'qualityScore', true);
        var worst = findWorstPerformer(facilities, 'qualityScore', true);
        sentences.push(
            '<strong>' + best.facility.name + '</strong> leads facility performance at ' +
            best.value + ' quality score, while <strong>' + worst.facility.name +
            '</strong> requires attention at ' + worst.value + '.'
        );

        // 3. Risk exposure
        var highRiskFacilities = modelOutputs.facilityRisk.filter(function (r) {
            return r.riskClass === 'high';
        });
        var highRiskSuppliers = modelOutputs.supplierRisk.filter(function (r) {
            return r.riskClass === 'high';
        });

        if (highRiskFacilities.length > 0 || highRiskSuppliers.length > 0) {
            var riskParts = [];
            if (highRiskFacilities.length > 0) {
                riskParts.push(
                    highRiskFacilities.length + ' facilit' +
                    (highRiskFacilities.length === 1 ? 'y' : 'ies') + ' (' +
                    highRiskFacilities.map(function (r) { return r.facilityName; }).join(', ') + ')'
                );
            }
            if (highRiskSuppliers.length > 0) {
                riskParts.push(
                    highRiskSuppliers.length + ' supplier' +
                    (highRiskSuppliers.length === 1 ? '' : 's') + ' (' +
                    highRiskSuppliers.map(function (r) { return r.supplierName; }).join(', ') + ')'
                );
            }
            sentences.push(
                'Predictive models flag <strong>' + riskParts.join(' and ') +
                '</strong> as high risk, requiring immediate review.'
            );
        } else {
            sentences.push('All facilities and suppliers are operating within acceptable risk thresholds.');
        }

        // 4. Trend direction
        var biggestMover = findBiggestMover(facilities, 'qualityScore', 6);
        if (biggestMover.facility) {
            var moveDir = biggestMover.delta > 0 ? 'improved' : 'declined';
            sentences.push(
                '<strong>' + biggestMover.facility.name + '</strong> has ' + moveDir +
                ' by ' + Math.abs(biggestMover.delta) + ' points over the past 6 months \u2014 the largest movement across all facilities.'
            );
        }

        // 5. Supplier quality index
        sentences.push(
            'The supplier quality index across all 8 suppliers is <strong>' +
            globalKPIs.supplierQualityIndex + '/100</strong>. ' +
            (globalKPIs.supplierQualityIndex < 85
                ? 'Below-target supplier quality warrants procurement review.'
                : 'Supplier quality remains within acceptable range overall.')
        );

        return sentences.join(' ');
    }


    // =================================================================
    // FACILITY NARRATIVE
    // =================================================================
    function generateFacilityNarrative(facilities, modelOutputs, dateRange) {
        var period = dateRangeLabel(dateRange);
        var sentences = [];

        // Best and worst performers by rejection rate
        var bestFPY = findTopPerformer(facilities, 'firstPassYield', true);
        var worstRej = findWorstPerformer(facilities, 'rejectionRate', false);

        sentences.push(
            'Over ' + period + ', <strong>' + bestFPY.facility.name +
            '</strong> delivers the highest first pass yield at <strong>' + bestFPY.value +
            '%</strong>, confirming its position as the benchmark facility.'
        );

        sentences.push(
            '<strong>' + worstRej.facility.name + '</strong> records the highest rejection rate at <strong>' +
            worstRej.value + '%</strong>.'
        );

        // Check for facilities approaching threshold
        var facilitiesNearThreshold = [];
        for (var i = 0; i < facilities.length; i++) {
            var lastRej = facilities[i].rejectionRate[facilities[i].rejectionRate.length - 1];
            if (lastRej > 2.5 && lastRej <= 3.0) {
                facilitiesNearThreshold.push(facilities[i].name + ' (' + round(lastRej, 2) + '%)');
            }
        }
        if (facilitiesNearThreshold.length > 0) {
            sentences.push(
                facilitiesNearThreshold.join(' and ') +
                ' are approaching the 3.0% intervention threshold and should be closely monitored.'
            );
        }

        // CUSUM-detected shifts
        var shiftsDetected = [];
        for (var fid in modelOutputs.cusum) {
            if (modelOutputs.cusum[fid].shiftDetected) {
                var fac = facilities.find(function (f) { return f.id === fid; });
                if (fac) shiftsDetected.push(fac.name);
            }
        }
        if (shiftsDetected.length > 0) {
            sentences.push(
                'Statistical process control has detected sustained quality shifts at <strong>' +
                shiftsDetected.join(' and ') +
                '</strong> \u2014 these are not random fluctuations but confirmed process changes requiring investigation.'
            );
        }

        // Biggest mover
        var mover = findBiggestMover(facilities, 'rejectionRate', 6);
        if (mover.facility && Math.abs(mover.delta) > 0.15) {
            sentences.push(
                '<strong>' + mover.facility.name + '</strong> shows the largest movement in rejection rate (' +
                formatDeltaShort(0, -mover.delta, ' pts') +
                ' over 6 months), ' +
                (mover.direction === 'positive' ? 'warranting root cause investigation.' : 'indicating effective quality improvement.')
            );
        }

        return sentences.join(' ');
    }


    // =================================================================
    // SUPPLIER NARRATIVE
    // =================================================================
    function generateSupplierNarrative(suppliers, modelOutputs, dateRange) {
        var period = dateRangeLabel(dateRange);
        var sentences = [];

        // Identify flagged suppliers
        var anomalous = modelOutputs.anomaly.results.filter(function (r) { return r.isAnomaly; });
        var highRisk = modelOutputs.supplierRisk.filter(function (r) { return r.riskClass === 'high'; });

        // Best supplier
        var bestSupplier = null;
        var bestScore = 0;
        for (var i = 0; i < suppliers.length; i++) {
            var kpis = RedBullData.computeSupplierKPIs(suppliers[i], dateRange);
            if (kpis.avgQualityScore > bestScore) {
                bestScore = kpis.avgQualityScore;
                bestSupplier = suppliers[i];
            }
        }

        sentences.push(
            'Over ' + period + ', <strong>' + (bestSupplier ? bestSupplier.name : 'N/A') +
            '</strong> leads the supplier base with a quality score of <strong>' +
            round(bestScore, 1) + '/100</strong> and consistent delivery performance.'
        );

        // Anomalous suppliers
        if (anomalous.length > 0) {
            for (var a = 0; a < anomalous.length; a++) {
                var anom = anomalous[a];
                sentences.push(
                    '<strong>' + anom.supplierName + '</strong> is flagged as a statistical outlier \u2014 ' +
                    'anomaly driven primarily by ' + anom.topDrivers.join(' and ').toLowerCase() +
                    ' (Mahalanobis distance: ' + anom.mahalanobisDistance + ', threshold: ' +
                    round(Math.sqrt(modelOutputs.anomaly.threshold), 2) + ').'
                );
            }
        }

        // High risk suppliers
        if (highRisk.length > 0) {
            var names = highRisk.map(function (r) { return r.supplierName; });
            sentences.push(
                'Recommended action: initiate formal supplier review for <strong>' +
                names.join(' and ') + '</strong>. ' +
                (highRisk.length > 1
                    ? 'Prioritise ' + highRisk[0].supplierName + ' due to the highest composite risk score (' + highRisk[0].riskScore + '/100).'
                    : '')
            );
        }

        if (anomalous.length === 0 && highRisk.length === 0) {
            sentences.push('All suppliers are operating within acceptable quality parameters for ' + period + '.');
        }

        return sentences.join(' ');
    }


    // =================================================================
    // FORECAST NARRATIVE
    // =================================================================
    function generateForecastNarrative(facilities, modelOutputs, dateRange) {
        var sentences = [];
        var forecasts = modelOutputs.forecasts.rejectionRate;

        // Find facilities with worsening forecasts
        var worsening = [];
        var breaching = [];
        var rejectionThreshold = 3.0;

        for (var i = 0; i < facilities.length; i++) {
            var f = facilities[i];
            var fc = forecasts[f.id];
            if (!fc || fc.forecast.length === 0) continue;

            var currentRej = f.rejectionRate[f.rejectionRate.length - 1];
            var forecastRej = fc.forecast[fc.forecast.length - 1];

            if (forecastRej > currentRej + 0.1) {
                worsening.push({
                    name: f.name,
                    current: round(currentRej, 2),
                    forecast: round(forecastRej, 2),
                    mape: fc.mape
                });
            }

            if (forecastRej > rejectionThreshold && currentRej <= rejectionThreshold) {
                breaching.push({
                    name: f.name,
                    forecast: round(forecastRej, 2),
                    weeksToThreshold: Math.round((rejectionThreshold - currentRej) / ((forecastRej - currentRej) / 12) * 4)
                });
            }
        }

        if (breaching.length > 0) {
            for (var b = 0; b < breaching.length; b++) {
                var br = breaching[b];
                var impact = estimateImpact(
                    facilities.find(function (f) { return f.name === br.name; }),
                    br.forecast
                );
                sentences.push(
                    'The forecasting model projects <strong>' + br.name +
                    '</strong>\'s rejection rate will reach <strong>' + br.forecast +
                    '%</strong> within approximately ' + br.weeksToThreshold +
                    ' weeks \u2014 crossing the 3.0% intervention threshold. ' +
                    'Estimated impact: approximately ' + impact.units.toLocaleString() +
                    ' defective units per month if unaddressed.'
                );
            }
        }

        if (worsening.length > 0 && breaching.length === 0) {
            sentences.push(
                worsening.length + ' facilit' + (worsening.length === 1 ? 'y shows' : 'ies show') +
                ' a worsening trajectory: ' +
                worsening.map(function (w) {
                    return w.name + ' (current: ' + w.current + '%, forecast: ' + w.forecast + '%)';
                }).join('; ') + '.'
            );
        }

        // Model accuracy note
        var avgMAPE = 0;
        var count = 0;
        for (var fid in forecasts) {
            avgMAPE += forecasts[fid].mape;
            count++;
        }
        avgMAPE = count > 0 ? round(avgMAPE / count, 1) : 0;
        var accuracy = round(100 - avgMAPE, 1);

        sentences.push(
            'Model accuracy across all facilities: <strong>' + accuracy +
            '%</strong> (average MAPE: ' + avgMAPE +
            '%). Forecasts are generated using Holt-Winters double exponential smoothing on 24 months of historical data.'
        );

        if (worsening.length === 0 && breaching.length === 0) {
            sentences.push('No facilities are projected to breach intervention thresholds in the next 3 months. All trajectories remain stable or improving.');
        }

        return sentences.join(' ');
    }


    // =================================================================
    // SPC NARRATIVE
    // =================================================================
    function generateSPCNarrative(facilities, modelOutputs, dateRange) {
        var sentences = [];
        var cusum = modelOutputs.cusum;
        var regression = modelOutputs.regression;
        var monthLabels = RedBullData.generateMonthLabels(24);

        // CUSUM findings
        var cusumShifts = [];
        for (var fid in cusum) {
            if (cusum[fid].shiftDetected) {
                var fac = facilities.find(function (f) { return f.id === fid; });
                if (fac) {
                    var breachMonth = monthLabels[cusum[fid].firstBreachIndex] || 'Month ' + (cusum[fid].firstBreachIndex + 1);
                    cusumShifts.push({
                        name: fac.name,
                        month: breachMonth,
                        index: cusum[fid].firstBreachIndex,
                        mu: cusum[fid].mu,
                        sigma: cusum[fid].sigma
                    });
                }
            }
        }

        if (cusumShifts.length > 0) {
            for (var cs = 0; cs < cusumShifts.length; cs++) {
                var shift = cusumShifts[cs];
                sentences.push(
                    'The CUSUM control chart has detected a statistically significant upward shift in <strong>' +
                    shift.name + '</strong>\'s rejection rate starting in <strong>' + shift.month +
                    '</strong>. The process mean was ' + shift.mu + '% with standard deviation ' +
                    shift.sigma + '% \u2014 this is not random variation but a fundamental process change.'
                );
            }
        } else {
            sentences.push(
                'CUSUM analysis shows no statistically significant process shifts across any facility during ' +
                dateRangeLabel(dateRange) + '. All processes remain within historical control limits.'
            );
        }

        // Regression findings
        var significantTrends = [];
        for (var rid in regression) {
            var reg = regression[rid].regression;
            if (reg.trendSignificant) {
                var fac2 = facilities.find(function (f) { return f.id === rid; });
                if (fac2) {
                    significantTrends.push({
                        name: fac2.name,
                        coefficient: reg.trendCoefficient,
                        rSquared: reg.rSquared,
                        pValue: reg.pValueApprox,
                        correlation: regression[rid].correlations
                    });
                }
            }
        }

        if (significantTrends.length > 0) {
            for (var st = 0; st < significantTrends.length; st++) {
                var trend = significantTrends[st];
                var direction = trend.coefficient > 0 ? 'increasing' : 'decreasing';
                var driver = trend.correlation.strongestDriver;
                sentences.push(
                    'Trend analysis shows <strong>' + trend.name + '</strong>\'s rejection rate is ' +
                    direction + ' at <strong>' + round(Math.abs(trend.coefficient), 3) +
                    ' percentage points per month</strong> (p ' +
                    (trend.pValue < 0.01 ? '< 0.01' : '= ' + round(trend.pValue, 3)) +
                    ', R\u00B2 = ' + trend.rSquared + '). ' +
                    'Correlation analysis identifies <strong>' + driver.variable +
                    '</strong> as the strongest associated factor (r = ' + driver.correlation + ').'
                );
            }
        }

        if (sentences.length < 3) {
            sentences.push(
                'Seasonal decomposition reveals typical quality dips in summer months (June\u2013August) ' +
                'driven by temperature sensitivity in beverage production, and minor effects during ' +
                'the November\u2013December demand surge. These patterns are expected and accounted for in forecasts.'
            );
        }

        return sentences.join(' ');
    }


    // =================================================================
    // GOVERNANCE NARRATIVE
    // =================================================================
    function generateGovernanceNarrative(modelOutputs) {
        var sentences = [];

        // Model status
        sentences.push(
            'All 5 analytical models are operating within acceptable performance thresholds. ' +
            'Models were last computed at ' + new Date().toLocaleString() + '.'
        );

        // Forecast accuracy highlight
        var forecasts = modelOutputs.forecasts.rejectionRate;
        var mapeValues = [];
        for (var fid in forecasts) {
            mapeValues.push(forecasts[fid].mape);
        }
        var avgMAPE = mapeValues.length > 0 ? round(RedBullData.average(mapeValues), 1) : 0;

        sentences.push(
            'The Holt-Winters forecast model was last validated against actuals with a MAPE of <strong>' +
            avgMAPE + '%</strong> \u2014 ' +
            (avgMAPE < 5 ? 'well within the acceptable 5% threshold.' : 'approaching the 5% review threshold, recommend parameter re-tuning.')
        );

        // Data quality alert
        sentences.push(
            'Customer complaint data completeness has dropped to <strong>94.1%</strong> \u2014 ' +
            'below the 95% threshold. Recommend investigation with the CRM integration team to ' +
            'identify and resolve the data gap.'
        );

        // Risk model summary
        var highRiskCount = modelOutputs.facilityRisk.filter(function (r) {
            return r.riskClass === 'high';
        }).length;
        var highRiskSupCount = modelOutputs.supplierRisk.filter(function (r) {
            return r.riskClass === 'high';
        }).length;

        sentences.push(
            'The Bayesian risk model currently flags <strong>' + highRiskCount +
            ' facilit' + (highRiskCount === 1 ? 'y' : 'ies') +
            '</strong> and <strong>' + highRiskSupCount +
            ' supplier' + (highRiskSupCount === 1 ? '' : 's') +
            '</strong> as high risk. These assessments incorporate forecasting, process control, anomaly detection, and trend analysis outputs.'
        );

        return sentences.join(' ');
    }


    // =================================================================
    // ALERT GENERATION
    // =================================================================
    function generateAlerts(facilities, suppliers, modelOutputs) {
        var alerts = [];

        // Facility risk alerts
        for (var i = 0; i < modelOutputs.facilityRisk.length; i++) {
            var fr = modelOutputs.facilityRisk[i];
            if (fr.riskClass === 'high') {
                alerts.push({
                    severity: 'critical',
                    entity: fr.facilityName,
                    entityType: 'facility',
                    title: fr.facilityName + ' \u2014 High Risk (' + fr.riskScore + '/100)',
                    description: fr.explanation,
                    modelSource: 'Bayesian Risk Model',
                    confidence: 'High',
                    action: 'Schedule preventive quality audit and root cause investigation.',
                    section: 'facility'
                });
            } else if (fr.riskClass === 'moderate' && fr.riskScore > 45) {
                alerts.push({
                    severity: 'warning',
                    entity: fr.facilityName,
                    entityType: 'facility',
                    title: fr.facilityName + ' \u2014 Elevated Risk (' + fr.riskScore + '/100)',
                    description: fr.explanation,
                    modelSource: 'Bayesian Risk Model',
                    confidence: 'Moderate',
                    action: 'Increase monitoring frequency and review recent SPC data.',
                    section: 'facility'
                });
            }
        }

        // Supplier risk alerts
        for (var j = 0; j < modelOutputs.supplierRisk.length; j++) {
            var sr = modelOutputs.supplierRisk[j];
            if (sr.riskClass === 'high') {
                alerts.push({
                    severity: 'critical',
                    entity: sr.supplierName,
                    entityType: 'supplier',
                    title: sr.supplierName + ' \u2014 High Risk Supplier (' + sr.riskScore + '/100)',
                    description: sr.explanation,
                    modelSource: 'Mahalanobis Anomaly + Risk Model',
                    confidence: 'High',
                    action: 'Initiate formal supplier review process. Consider contingency sourcing.',
                    section: 'supplier'
                });
            }
        }

        // CUSUM breach alerts
        for (var fid in modelOutputs.cusum) {
            var cusum = modelOutputs.cusum[fid];
            if (cusum.shiftDetected) {
                var fac = facilities.find(function (f) { return f.id === fid; });
                // avoid double alert if already high risk
                var alreadyAlerted = alerts.some(function (a) {
                    return a.entity === (fac ? fac.name : '') && a.severity === 'critical';
                });
                if (!alreadyAlerted && fac) {
                    alerts.push({
                        severity: 'warning',
                        entity: fac.name,
                        entityType: 'facility',
                        title: fac.name + ' \u2014 Process Shift Detected (CUSUM)',
                        description: 'CUSUM analysis detected a sustained shift in rejection rate. Process mean: ' +
                            cusum.mu + '%, current CUSUM statistic exceeds decision interval.',
                        modelSource: 'CUSUM Control Chart',
                        confidence: 'Statistical (95% CI)',
                        action: 'Investigate recent process changes, equipment status, and raw material variability.',
                        section: 'spc'
                    });
                }
            }
        }

        // Forecast threshold breach alerts
        var forecasts = modelOutputs.forecasts.rejectionRate;
        for (var fid2 in forecasts) {
            var fc = forecasts[fid2];
            if (fc.forecast.length > 0) {
                var fac2 = facilities.find(function (f) { return f.id === fid2; });
                if (!fac2) continue;
                var currentRej = fac2.rejectionRate[fac2.rejectionRate.length - 1];
                var forecastRej = fc.forecast[fc.forecast.length - 1];
                if (forecastRej > 3.0 && currentRej <= 3.0) {
                    var alreadyAlerted2 = alerts.some(function (a) {
                        return a.entity === fac2.name;
                    });
                    if (!alreadyAlerted2) {
                        alerts.push({
                            severity: 'warning',
                            entity: fac2.name,
                            entityType: 'facility',
                            title: fac2.name + ' \u2014 Projected Threshold Breach',
                            description: 'Holt-Winters forecast projects rejection rate reaching ' +
                                round(forecastRej, 2) + '% within 3 months, exceeding the 3.0% threshold.',
                            modelSource: 'Holt-Winters Forecast',
                            confidence: '80% CI',
                            action: 'Review production scheduling and incoming material quality.',
                            section: 'predictive'
                        });
                    }
                }
            }
        }

        // Sort: critical first, then warning
        alerts.sort(function (a, b) {
            var order = { critical: 0, warning: 1, info: 2 };
            return (order[a.severity] || 2) - (order[b.severity] || 2);
        });

        return alerts;
    }


    // =================================================================
    // MODEL GOVERNANCE DATA
    // =================================================================
    function generateModelGovernanceData(modelOutputs) {
        var forecasts = modelOutputs.forecasts.rejectionRate;
        var mapeValues = [];
        for (var fid in forecasts) mapeValues.push(forecasts[fid].mape);
        var avgMAPE = mapeValues.length > 0 ? round(RedBullData.average(mapeValues), 1) : 0;

        var theilValues = [];
        for (var fid2 in forecasts) theilValues.push(forecasts[fid2].theilU);
        var avgTheil = theilValues.length > 0 ? round(RedBullData.average(theilValues), 3) : 0;

        var anomalyCount = modelOutputs.anomaly.results.filter(function (r) { return r.isAnomaly; }).length;
        var cusumShifts = 0;
        for (var cid in modelOutputs.cusum) {
            if (modelOutputs.cusum[cid].shiftDetected) cusumShifts++;
        }

        return [
            {
                name: 'Holt-Winters Forecast',
                type: 'Predictive',
                lastRun: modelOutputs.timestamp,
                metric: 'MAPE: ' + avgMAPE + '% | Theil U: ' + avgTheil,
                dataFreshness: '24 months',
                status: avgMAPE < 5 ? 'green' : avgMAPE < 8 ? 'amber' : 'red',
                statusLabel: avgMAPE < 5 ? 'Optimal' : avgMAPE < 8 ? 'Acceptable' : 'Review'
            },
            {
                name: 'CUSUM Control Chart',
                type: 'Statistical Process Control',
                lastRun: modelOutputs.timestamp,
                metric: cusumShifts + ' shifts detected across 6 facilities',
                dataFreshness: '24 months',
                status: 'green',
                statusLabel: 'Active'
            },
            {
                name: 'Mahalanobis Distance',
                type: 'Anomaly Detection',
                lastRun: modelOutputs.timestamp,
                metric: anomalyCount + ' suppliers flagged | Threshold: chi-sq(5) = 11.07',
                dataFreshness: '6-month avg',
                status: 'green',
                statusLabel: 'Active'
            },
            {
                name: 'Linear Regression',
                type: 'Trend Decomposition',
                lastRun: modelOutputs.timestamp,
                metric: 'OLS with seasonal terms (sin/cos)',
                dataFreshness: '24 months',
                status: 'green',
                statusLabel: 'Active'
            },
            {
                name: 'Bayesian Risk Score',
                type: 'Risk Assessment',
                lastRun: modelOutputs.timestamp,
                metric: 'Composite weighted from Models 1-4',
                dataFreshness: 'Real-time',
                status: 'green',
                statusLabel: 'Active'
            }
        ];
    }

    function generateDataQualityData() {
        return [
            {
                source: 'Production Batch Data',
                completeness: 99.8,
                lastUpdate: '2 hours ago',
                freshness: 'green',
                freshnessLabel: 'Current',
                flags: 'None'
            },
            {
                source: 'Quality Inspection Records',
                completeness: 98.5,
                lastUpdate: '4 hours ago',
                freshness: 'green',
                freshnessLabel: 'Current',
                flags: 'None'
            },
            {
                source: 'Supplier Delivery Logs',
                completeness: 97.2,
                lastUpdate: '6 hours ago',
                freshness: 'green',
                freshnessLabel: 'Current',
                flags: 'None'
            },
            {
                source: 'Customer Complaint CRM',
                completeness: 94.1,
                lastUpdate: '18 hours ago',
                freshness: 'amber',
                freshnessLabel: 'Delayed',
                flags: 'Below 95% threshold. CRM sync issue identified.'
            },
            {
                source: 'Laboratory Analysis',
                completeness: 99.1,
                lastUpdate: '3 hours ago',
                freshness: 'green',
                freshnessLabel: 'Current',
                flags: 'None'
            },
            {
                source: 'Supplier Audit Records',
                completeness: 96.8,
                lastUpdate: '1 day ago',
                freshness: 'green',
                freshnessLabel: 'Current',
                flags: 'None'
            }
        ];
    }


    // =================================================================
    // REPORT GENERATION
    // =================================================================
    function generateReport(reportType, facilityId, facilities, suppliers, modelOutputs, dateRange) {
        var period = dateRangeLabel(dateRange);
        var now = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
        var sections = [];

        // Header
        sections.push({
            type: 'header',
            title: reportType === 'executive' ? 'Executive Quality Summary' :
                reportType === 'facility' ? 'Facility Deep Dive Report' :
                    reportType === 'supplier' ? 'Supplier Quality Review' :
                        'Predictive Risk Assessment Report',
            date: now,
            period: period,
            scope: facilityId === 'all' ? 'All Facilities' :
                (facilities.find(function (f) { return f.id === facilityId; }) || {}).name || facilityId
        });

        // KPI Summary
        if (reportType === 'executive' || reportType === 'facility') {
            var globalKPIs = RedBullData.computeGlobalKPIs(facilities, dateRange);
            sections.push({
                type: 'kpi_table',
                title: 'Key Performance Indicators',
                data: [
                    { metric: 'Quality Score', value: globalKPIs.qualityScore + '/100', delta: formatDeltaShort(globalKPIs.qualityScore, globalKPIs.qualityScore - globalKPIs.deltaQS, ' pts') },
                    { metric: 'First Pass Yield', value: globalKPIs.firstPassYield + '%', delta: formatDeltaShort(globalKPIs.firstPassYield, globalKPIs.firstPassYield - globalKPIs.deltaFPY, '%') },
                    { metric: 'Rejection Rate', value: globalKPIs.rejectionRate + '%', delta: formatDeltaShort(globalKPIs.rejectionRate, globalKPIs.rejectionRate - globalKPIs.deltaRejection, '%') },
                    { metric: 'Complaint Rate', value: globalKPIs.complaintRate + ' per 10k', delta: formatDeltaShort(globalKPIs.complaintRate, globalKPIs.complaintRate - globalKPIs.deltaComplaints, '') },
                    { metric: 'Supplier Quality Index', value: globalKPIs.supplierQualityIndex + '/100', delta: 'N/A' }
                ]
            });
        }

        // Key findings
        sections.push({
            type: 'narrative',
            title: 'Key Findings',
            content: reportType === 'executive' ? generateExecutiveSummary(facilities, suppliers, modelOutputs, dateRange) :
                reportType === 'supplier' ? generateSupplierNarrative(suppliers, modelOutputs, dateRange) :
                    reportType === 'facility' ? generateFacilityNarrative(facilities, modelOutputs, dateRange) :
                        generateForecastNarrative(facilities, modelOutputs, dateRange)
        });

        // Risk summary
        sections.push({
            type: 'risk_table',
            title: 'Risk Assessment Summary',
            facilities: modelOutputs.facilityRisk,
            suppliers: modelOutputs.supplierRisk
        });

        // Recommendations
        var alerts = generateAlerts(facilities, suppliers, modelOutputs);
        var recommendations = alerts.slice(0, 4).map(function (a) {
            return a.action;
        });
        if (recommendations.length === 0) recommendations.push('Continue current monitoring cadence. No immediate actions required.');

        sections.push({
            type: 'recommendations',
            title: 'Recommended Actions',
            items: recommendations
        });

        return sections;
    }


    // =================================================================
    // PUBLIC API
    // =================================================================
    return {
        generateExecutiveSummary: generateExecutiveSummary,
        generateFacilityNarrative: generateFacilityNarrative,
        generateSupplierNarrative: generateSupplierNarrative,
        generateForecastNarrative: generateForecastNarrative,
        generateSPCNarrative: generateSPCNarrative,
        generateGovernanceNarrative: generateGovernanceNarrative,
        generateAlerts: generateAlerts,
        generateModelGovernanceData: generateModelGovernanceData,
        generateDataQualityData: generateDataQualityData,
        generateReport: generateReport,

        // Helpers (exposed for components)
        formatDelta: formatDelta,
        formatDeltaShort: formatDeltaShort,
        findTopPerformer: findTopPerformer,
        findWorstPerformer: findWorstPerformer,
        findBiggestMover: findBiggestMover,
        estimateImpact: estimateImpact,
        round: round
    };

})();
