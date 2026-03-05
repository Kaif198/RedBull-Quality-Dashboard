// =====================================================================
// RED BULL QPI PLATFORM — Main Application
// Tab sections: Executive, Facility, Supplier, Predictive, SPC, Governance
// =====================================================================

// =================================================================
// SECTION 1: EXECUTIVE SUMMARY
// =================================================================
function ExecutiveSummary(props) {
    var d = props.data, m = props.models, dr = props.dateRange;
    var gk = RedBullData.computeGlobalKPIs(d.facilities, dr);
    var narrative = NarrativeEngine.generateExecutiveSummary(d.facilities, d.suppliers, m, dr);
    var alerts = NarrativeEngine.generateAlerts(d.facilities, d.suppliers, m).slice(0, 3);
    var topRisk = m.facilityRisk.length > 0 ? m.facilityRisk[0] : { riskScore: 0, riskLevel: 'Low' };
    // Sparkline data
    var sparkMetrics = [
        { label: 'Quality Score', data: d.facilities.map(function (f) { return RedBullData.sliceDataByRange(f.qualityScore, dr); }).reduce(function (a, b) { return a.map(function (v, i) { return v + (b[i] || 0); }); }).map(function (v) { return v / d.facilities.length; }) },
        { label: 'Rejection Rate', data: d.facilities.map(function (f) { return RedBullData.sliceDataByRange(f.rejectionRate, dr); }).reduce(function (a, b) { return a.map(function (v, i) { return v + (b[i] || 0); }); }).map(function (v) { return v / d.facilities.length; }) },
        { label: 'First Pass Yield', data: d.facilities.map(function (f) { return RedBullData.sliceDataByRange(f.firstPassYield, dr); }).reduce(function (a, b) { return a.map(function (v, i) { return v + (b[i] || 0); }); }).map(function (v) { return v / d.facilities.length; }) },
        { label: 'Complaint Rate', data: d.facilities.map(function (f) { return RedBullData.sliceDataByRange(f.complaintRate, dr); }).reduce(function (a, b) { return a.map(function (v, i) { return v + (b[i] || 0); }); }).map(function (v) { return v / d.facilities.length; }) }
    ];

    return React.createElement('div', null,
        React.createElement('div', { className: 'section-header' },
            React.createElement('h1', { className: 'heading-hero' }, 'Quality Performance Intelligence'),
            React.createElement('p', { className: 'section-tagline' }, 'Global Quality Operations \u2014 Strategic Overview')
        ),
        React.createElement('div', { className: 'grid-kpi mb-xl' },
            React.createElement(KPICard, { label: 'Overall Quality Score', value: gk.qualityScore, showRing: true, delta: gk.deltaQS, deltaUnit: ' pts', delay: 1, ringColor: gk.qualityScore >= 85 ? '#10B981' : '#F59E0B' }),
            React.createElement(KPICard, { label: 'First Pass Yield', value: gk.firstPassYield, unit: '%', delta: gk.deltaFPY, deltaUnit: '%', delay: 2 }),
            React.createElement(KPICard, { label: 'Batch Rejection Rate', value: gk.rejectionRate, unit: '%', delta: gk.deltaRejection, deltaUnit: '%', invertDelta: true, delay: 3 }),
            React.createElement(KPICard, { label: 'Customer Complaints', value: gk.complaintRate, unit: ' /10k', delta: gk.deltaComplaints, invertDelta: true, delay: 4 }),
            React.createElement(KPICard, { label: 'Supplier Quality Index', value: gk.supplierQualityIndex, unit: '/100', delta: 0, deltaUnit: '', delay: 5 }),
            React.createElement(KPICard, { label: 'Risk Exposure', value: topRisk.riskScore, showRing: true, delta: 0, delay: 6, ringColor: topRisk.riskClass === 'high' ? '#EF4444' : topRisk.riskClass === 'moderate' ? '#F59E0B' : '#10B981' })
        ),
        React.createElement(Section, null,
            React.createElement('div', { className: 'sparkline-panel mb-xl' },
                sparkMetrics.map(function (sm, idx) {
                    return React.createElement('div', { className: 'sparkline-item', key: idx },
                        React.createElement('div', { className: 'sparkline-label' }, sm.label),
                        React.createElement(PlotlyChart, { data: [{ y: sm.data, type: 'scatter', mode: 'lines', fill: 'tozeroy', line: { color: '#DB0A40', width: 2 }, fillcolor: 'rgba(219,10,64,0.08)', hoverinfo: 'y' }], layout: { margin: { l: 0, r: 0, t: 0, b: 0 }, height: 50, xaxis: { visible: false }, yaxis: { visible: false } }, style: { height: 50 } })
                    );
                })
            )
        ),
        React.createElement(Section, null,
            React.createElement(NarrativeBlock, { label: 'EXECUTIVE INSIGHT', text: narrative })
        ),
        alerts.length > 0 ? React.createElement(Section, { className: 'mt-xl' },
            React.createElement('h3', { className: 'heading-card mb-md' }, 'Key Alerts'),
            React.createElement('div', { className: 'alert-strip' },
                alerts.map(function (a, i) { return React.createElement(AlertCard, { key: i, alert: a, onNavigate: props.onTabChange }); })
            )
        ) : null
    );
}

// =================================================================
// SECTION 2: FACILITY PERFORMANCE
// =================================================================
function FacilityPerformance(props) {
    var d = props.data, m = props.models, dr = props.dateRange;
    var selFac = React.useState(d.facilities[0].id); var selectedFac = selFac[0]; var setSelectedFac = selFac[1];
    var narrative = NarrativeEngine.generateFacilityNarrative(d.facilities, m, dr);

    // Grouped bar data
    var facNames = d.facilities.map(function (f) { return f.name; });
    var rejData = d.facilities.map(function (f) { var k = RedBullData.computeFacilityKPIs(f, dr); return k.avgRejection; });
    var compData = d.facilities.map(function (f) { var k = RedBullData.computeFacilityKPIs(f, dr); return k.avgComplaints * 10; }); // scale for visibility
    var dpmData = d.facilities.map(function (f) { var k = RedBullData.computeFacilityKPIs(f, dr); return k.avgDPM / 1000; }); // scale to thousands

    // Heatmap data
    var heatZ = [], heatY = [];
    d.facilities.forEach(function (f) {
        heatY.push(f.name);
        heatZ.push(f.qualityScore.slice(-12));
    });
    var heatX = d.facilities[0].months.slice(-12);

    // Forecast chart for selected facility
    var selF = d.facilities.find(function (f) { return f.id === selectedFac; });
    var fc = m.forecasts.rejectionRate[selectedFac];
    var forecastMonths = ['Month 25', 'Month 26', 'Month 27'];
    var allMonths = selF.months.concat(forecastMonths);

    return React.createElement('div', null,
        React.createElement('div', { className: 'section-header' },
            React.createElement('h2', { className: 'heading-section' }, 'Production Quality by Facility'),
            React.createElement('p', { className: 'section-tagline' }, 'Compare facility performance and identify intervention targets')
        ),
        React.createElement('div', { className: 'grid-facility mb-xl' },
            d.facilities.map(function (f, i) {
                var kpis = RedBullData.computeFacilityKPIs(f, dr);
                var risk = m.facilityRisk.find(function (r) { return r.facilityId === f.id; });
                return React.createElement(FacilityCard, { key: f.id, facility: f, kpis: kpis, risk: risk, delay: i + 1 });
            })
        ),
        React.createElement(Section, { className: 'mt-xl' },
            React.createElement('div', { className: 'card card-no-hover card-chart' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Facility Comparison')),
                React.createElement(PlotlyChart, {
                    data: [
                        { x: facNames, y: rejData, name: 'Rejection Rate %', type: 'bar', marker: { color: '#DB0A40' } },
                        { x: facNames, y: compData, name: 'Complaints (x10)', type: 'bar', marker: { color: '#C0C0C0' } },
                        { x: facNames, y: dpmData, name: 'DPM (thousands)', type: 'bar', marker: { color: '#1E3A5F' } }
                    ], layout: { barmode: 'group', height: 350, title: { text: 'Key Metrics by Facility', font: { color: '#0D1117', family: 'Barlow Condensed', size: 16 } }, legend: { orientation: 'h', y: -0.15 } }
                })
            )
        ),
        React.createElement(Section, { className: 'mt-xl' },
            React.createElement('div', { className: 'card card-no-hover card-chart' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Quality Score Heatmap (Last 12 Months)')),
                React.createElement(PlotlyChart, { data: [{ z: heatZ, x: heatX, y: heatY, type: 'heatmap', colorscale: [[0, '#DB0A40'], [0.5, '#F59E0B'], [1, '#10B981']], hoverinfo: 'z+x+y', showscale: true, colorbar: { title: 'Score', titlefont: { color: '#4B5563' }, tickfont: { color: '#4B5563' } } }], layout: { height: 300, margin: { l: 120 } } })
            )
        ),
        React.createElement(Section, { className: 'mt-xl' },
            React.createElement('div', { className: 'card card-no-hover card-chart' },
                React.createElement('div', { className: 'card-header' },
                    React.createElement('h3', { className: 'card-title' }, 'Rejection Rate Forecast'),
                    React.createElement('div', { className: 'select-wrapper' },
                        React.createElement('select', { className: 'select-input', value: selectedFac, onChange: function (e) { setSelectedFac(e.target.value); } },
                            d.facilities.map(function (f) { return React.createElement('option', { key: f.id, value: f.id }, f.name); })
                        )
                    )
                ),
                fc ? React.createElement(PlotlyChart, {
                    data: [
                        { x: selF.months, y: selF.rejectionRate, name: 'Actual', type: 'scatter', mode: 'lines+markers', line: { color: '#C0C0C0', width: 2 }, marker: { size: 4 } },
                        { x: forecastMonths, y: fc.forecast, name: 'Forecast', type: 'scatter', mode: 'lines+markers', line: { color: '#DB0A40', width: 3, dash: 'dot' }, marker: { size: 6 } },
                        { x: forecastMonths.concat(forecastMonths.slice().reverse()), y: fc.forecastCI95.map(function (c) { return c.upper; }).concat(fc.forecastCI95.slice().reverse().map(function (c) { return c.lower; })), fill: 'toself', fillcolor: 'rgba(219,10,64,0.08)', line: { color: 'transparent' }, name: '95% CI', hoverinfo: 'skip' },
                        { x: forecastMonths.concat(forecastMonths.slice().reverse()), y: fc.forecastCI80.map(function (c) { return c.upper; }).concat(fc.forecastCI80.slice().reverse().map(function (c) { return c.lower; })), fill: 'toself', fillcolor: 'rgba(219,10,64,0.15)', line: { color: 'transparent' }, name: '80% CI', hoverinfo: 'skip' }
                    ], layout: { height: 380, yaxis: { title: 'Rejection Rate %' }, shapes: [{ type: 'line', y0: 3.0, y1: 3.0, x0: 0, x1: 1, xref: 'paper', line: { color: '#EF4444', width: 1, dash: 'dash' } }], annotations: [{ x: 1, xref: 'paper', y: 3.0, text: 'Threshold (3.0%)', showarrow: false, font: { color: '#EF4444', size: 10 }, xanchor: 'right' }] }
                }) : null
            )
        ),
        React.createElement(Section, { className: 'mt-xl' },
            React.createElement(NarrativeBlock, { label: 'FACILITY ANALYSIS', text: narrative })
        )
    );
}

// =================================================================
// SECTION 3: SUPPLIER SCORECARD
// =================================================================
function SupplierScorecard(props) {
    var d = props.data, m = props.models, dr = props.dateRange;
    var narrative = NarrativeEngine.generateSupplierNarrative(d.suppliers, m, dr);

    // Bubble chart
    var suppKPIs = d.suppliers.map(function (s) { return { s: s, k: RedBullData.computeSupplierKPIs(s, dr) }; });
    var bubbleColors = suppKPIs.map(function (sk) { return sk.k.avgQualityScore; });

    // Radar chart
    var anomaly = m.anomaly;
    var radarTraces = d.suppliers.map(function (s, i) {
        var r = anomaly.results[i];
        var feats = r ? r.features : [0, 0, 0, 0, 0];
        // Normalize features for radar
        var maxFeats = [6, 15, 5, 10, 30];
        var normFeats = feats.map(function (f, fi) { return Math.min(f / maxFeats[fi], 1) * 100; });
        normFeats.push(normFeats[0]); // close radar
        return {
            type: 'scatterpolar', mode: 'lines',
            r: normFeats,
            theta: ['Defect Rate', 'Delivery Issues', 'NCR Count', 'Lot Rejection', 'Quality Gap', 'Defect Rate'],
            name: s.name,
            line: { color: (r && r.isAnomaly) ? '#DB0A40' : 'rgba(192,192,192,0.3)', width: r && r.isAnomaly ? 3 : 1 },
            fill: (r && r.isAnomaly) ? 'toself' : 'none',
            fillcolor: (r && r.isAnomaly) ? 'rgba(219,10,64,0.08)' : 'transparent'
        };
    });

    // Sort table data
    var sortState = React.useState({ col: 'riskScore', asc: false }); var sortBy = sortState[0]; var setSortBy = sortState[1];
    var tableRows = d.suppliers.map(function (s) {
        var k = RedBullData.computeSupplierKPIs(s, dr);
        var risk = m.supplierRisk.find(function (r) { return r.supplierId === s.id; }) || {};
        var anom = anomaly.results.find(function (r) { return r.supplierId === s.id; }) || {};
        return { name: s.name, type: s.type, qualityScore: k.avgQualityScore, defectRate: k.avgDefectRate, otd: k.avgOTD, ncr: k.totalNCR, lotAcceptance: k.avgLotAcceptance, riskScore: risk.riskScore || 0, anomalyScore: NarrativeEngine.round(anom.anomalyScore || 0, 2), riskLevel: risk.riskLevel || 'Low' };
    });
    tableRows.sort(function (a, b) { var v = sortBy.asc ? 1 : -1; return a[sortBy.col] > b[sortBy.col] ? v : -v; });

    function thClick(col) { setSortBy({ col: col, asc: sortBy.col === col ? !sortBy.asc : false }); }
    function cellClass(val, low, high) { return val >= high ? 'table-cell-success' : val >= low ? '' : 'table-cell-danger'; }

    return React.createElement('div', null,
        React.createElement('div', { className: 'section-header' },
            React.createElement('h2', { className: 'heading-section' }, 'Supplier Quality Scorecard'),
            React.createElement('p', { className: 'section-tagline' }, 'Evaluate supplier performance across multiple quality dimensions')
        ),
        React.createElement('div', { className: 'grid-supplier mb-xl' },
            d.suppliers.map(function (s, i) {
                var k = RedBullData.computeSupplierKPIs(s, dr);
                var risk = m.supplierRisk.find(function (r) { return r.supplierId === s.id; });
                return React.createElement(SupplierCard, { key: s.id, supplier: s, kpis: k, risk: risk, delay: i + 1 });
            })
        ),
        React.createElement(Section, { className: 'grid-charts-2x mt-xl' },
            React.createElement('div', { className: 'card card-no-hover card-chart' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Supplier Landscape')),
                React.createElement(PlotlyChart, {
                    data: [{
                        x: suppKPIs.map(function (sk) { return sk.k.avgDefectRate; }),
                        y: suppKPIs.map(function (sk) { return sk.k.avgOTD; }),
                        text: d.suppliers.map(function (s) { return s.name; }),
                        mode: 'markers', type: 'scatter',
                        marker: { size: suppKPIs.map(function (sk) { return Math.max(sk.k.totalVolume / 30, 12); }), color: bubbleColors, colorscale: [[0, '#DB0A40'], [0.5, '#F59E0B'], [1, '#10B981']], showscale: true, colorbar: { title: 'QS', tickfont: { color: '#4B5563' }, titlefont: { color: '#4B5563' } }, line: { color: 'rgba(0,0,0,0.12)', width: 1 } },
                        hovertemplate: '%{text}<br>Defect: %{x}%<br>OTD: %{y}%<extra></extra>'
                    }], layout: { height: 380, xaxis: { title: 'Defect Rate %' }, yaxis: { title: 'On-Time Delivery %' } }
                })
            ),
            React.createElement('div', { className: 'card card-no-hover card-chart' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Anomaly Detection Radar')),
                React.createElement(PlotlyChart, { data: radarTraces, layout: { height: 380, polar: { bgcolor: 'transparent', radialaxis: { visible: true, range: [0, 100], gridcolor: 'rgba(0,0,0,0.08)', tickfont: { color: '#4B5563' } }, angularaxis: { gridcolor: 'rgba(0,0,0,0.08)', tickfont: { color: '#1F2937', size: 10 } } }, showlegend: false } })
            )
        ),
        React.createElement(Section, { className: 'mt-xl' },
            React.createElement('div', { className: 'card card-no-hover' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Supplier Risk Table')),
                React.createElement('div', { className: 'data-table-container' },
                    React.createElement('table', { className: 'data-table' },
                        React.createElement('thead', null, React.createElement('tr', null,
                            ['name', 'type', 'qualityScore', 'defectRate', 'otd', 'ncr', 'lotAcceptance', 'anomalyScore', 'riskScore'].map(function (col) {
                                var labels = { name: 'Supplier', type: 'Type', qualityScore: 'QS', defectRate: 'Defect %', otd: 'OTD %', ncr: 'NCRs', lotAcceptance: 'Lot Accept %', anomalyScore: 'Anomaly', riskScore: 'Risk' };
                                return React.createElement('th', { key: col, onClick: function () { thClick(col); }, className: sortBy.col === col ? 'sorted' : '' }, labels[col] || col);
                            })
                        )),
                        React.createElement('tbody', null, tableRows.map(function (row) {
                            return React.createElement('tr', { key: row.name },
                                React.createElement('td', { style: { color: '#0D1117', fontWeight: 600 } }, row.name),
                                React.createElement('td', null, row.type),
                                React.createElement('td', { className: 'table-cell-number ' + cellClass(row.qualityScore, 75, 85) }, row.qualityScore),
                                React.createElement('td', { className: 'table-cell-number ' + (row.defectRate > 3 ? 'table-cell-danger' : '') }, row.defectRate + '%'),
                                React.createElement('td', { className: 'table-cell-number ' + cellClass(row.otd, 90, 95) }, row.otd + '%'),
                                React.createElement('td', { className: 'table-cell-number ' + (row.ncr > 10 ? 'table-cell-danger' : '') }, row.ncr),
                                React.createElement('td', { className: 'table-cell-number ' + cellClass(row.lotAcceptance, 93, 97) }, row.lotAcceptance + '%'),
                                React.createElement('td', { className: 'table-cell-number ' + (row.anomalyScore > 0.5 ? 'table-cell-danger' : '') }, row.anomalyScore),
                                React.createElement('td', null, React.createElement(RiskBadge, { score: row.riskScore, level: row.riskLevel }))
                            );
                        }))
                    )
                )
            )
        ),
        React.createElement(Section, { className: 'mt-xl' },
            React.createElement(NarrativeBlock, { label: 'SUPPLIER ANALYSIS', text: narrative })
        )
    );
}

// =================================================================
// SECTION 4: PREDICTIVE ANALYTICS
// =================================================================
function PredictiveAnalytics(props) {
    var d = props.data, m = props.models, dr = props.dateRange;
    var narrative = NarrativeEngine.generateForecastNarrative(d.facilities, m, dr);
    var forecasts = m.forecasts.rejectionRate;
    var forecastMonths = ['Month 25', 'Month 26', 'Month 27'];

    // Risk matrix data
    var riskPts = m.facilityRisk.map(function (r) {
        var fac = d.facilities.find(function (f) { return f.id === r.facilityId; });
        var fc = forecasts[r.facilityId];
        var likelihood = fc ? Math.min((fc.forecast[2] || 0) / 4 * 100, 100) : 0;
        var volume = fac ? RedBullData.average(fac.batchVolume.slice(-3)) : 0;
        var impact = volume / 150; // scale
        return { name: r.facilityName, x: likelihood, y: impact, risk: r.riskClass };
    });

    return React.createElement('div', null,
        React.createElement('div', { className: 'section-header' },
            React.createElement('h2', { className: 'heading-section' }, 'Predictive Analytics & Forecasting'),
            React.createElement('p', { className: 'section-tagline' }, 'Shift from reactive to proactive quality management')
        ),
        React.createElement(Section, null,
            React.createElement('div', { className: 'grid-forecast mb-xl' },
                d.facilities.map(function (f, idx) {
                    var fc = forecasts[f.id];
                    if (!fc) return null;
                    return React.createElement('div', { className: 'card card-no-hover card-chart-sm', key: f.id },
                        React.createElement('div', { className: 'card-title', style: { marginBottom: 8 } }, f.flag + ' ' + f.name),
                        React.createElement(PlotlyChart, {
                            data: [
                                { x: f.months, y: f.rejectionRate, name: 'Actual', type: 'scatter', mode: 'lines', line: { color: '#C0C0C0', width: 2 } },
                                { x: forecastMonths, y: fc.forecast, name: 'Forecast', type: 'scatter', mode: 'lines+markers', line: { color: '#DB0A40', width: 2, dash: 'dot' }, marker: { size: 5 } },
                                { x: forecastMonths.concat(forecastMonths.slice().reverse()), y: fc.forecastCI80.map(function (c) { return c.upper; }).concat(fc.forecastCI80.slice().reverse().map(function (c) { return c.lower; })), fill: 'toself', fillcolor: 'rgba(219,10,64,0.12)', line: { color: 'transparent' }, name: '80% CI', hoverinfo: 'skip', showlegend: false }
                            ], layout: { height: 220, margin: { l: 40, r: 10, t: 10, b: 30 }, showlegend: false, yaxis: { title: '' } }, style: { height: 220 }
                        })
                    );
                })
            )
        ),
        React.createElement(Section, { className: 'mt-xl' },
            React.createElement('div', { className: 'card card-no-hover' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Model Performance Metrics')),
                React.createElement('div', { className: 'data-table-container' },
                    React.createElement('table', { className: 'data-table' },
                        React.createElement('thead', null, React.createElement('tr', null, ['Facility', 'MAE', 'MAPE', 'Theil U', 'Accuracy'].map(function (h) { return React.createElement('th', { key: h }, h); }))),
                        React.createElement('tbody', null, d.facilities.map(function (f) {
                            var fc = forecasts[f.id]; if (!fc) return null;
                            return React.createElement('tr', { key: f.id },
                                React.createElement('td', { style: { color: '#0D1117', fontWeight: 600 } }, f.name),
                                React.createElement('td', { className: 'table-cell-number' }, fc.mae),
                                React.createElement('td', { className: 'table-cell-number' }, fc.mape + '%'),
                                React.createElement('td', { className: 'table-cell-number' }, fc.theilU),
                                React.createElement('td', { className: 'table-cell-number table-cell-success' }, NarrativeEngine.round(100 - fc.mape, 1) + '%')
                            );
                        }))
                    )
                )
            )
        ),
        React.createElement(Section, { className: 'mt-xl grid-charts-2x' },
            React.createElement('div', { className: 'card card-no-hover card-chart' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Risk Matrix')),
                React.createElement(PlotlyChart, {
                    data: [{
                        x: riskPts.map(function (p) { return p.x; }), y: riskPts.map(function (p) { return p.y; }),
                        text: riskPts.map(function (p) { return p.name; }), mode: 'markers+text', type: 'scatter',
                        textposition: 'top center', textfont: { color: '#1F2937', size: 11, family: 'DM Sans, sans-serif' },
                        marker: { size: 14, color: riskPts.map(function (p) { return p.risk === 'high' ? '#EF4444' : p.risk === 'moderate' ? '#F59E0B' : '#10B981'; }), line: { color: 'rgba(255,255,255,0.3)', width: 1 } }
                    }], layout: { height: 350, xaxis: { title: 'Likelihood of Threshold Breach', range: [0, 100] }, yaxis: { title: 'Impact (Volume)', range: [0, 120] }, shapes: [{ type: 'rect', x0: 50, x1: 100, y0: 60, y1: 120, fillcolor: 'rgba(239,68,68,0.06)', line: { width: 0 } }, { type: 'rect', x0: 0, x1: 50, y0: 0, y1: 60, fillcolor: 'rgba(16,185,129,0.04)', line: { width: 0 } }] }
                })
            ),
            React.createElement('div', { className: 'card card-no-hover' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Early Warning Alerts')),
                React.createElement('div', { className: 'alert-strip', style: { maxHeight: 340, overflowY: 'auto' } },
                    NarrativeEngine.generateAlerts(d.facilities, d.suppliers, m).map(function (a, i) {
                        return React.createElement(AlertCard, { key: i, alert: a });
                    })
                )
            )
        ),
        React.createElement(Section, { className: 'mt-xl' },
            React.createElement(NarrativeBlock, { label: 'FORECAST ANALYSIS', text: narrative })
        )
    );
}

// =================================================================
// SECTION 5: STATISTICAL PROCESS CONTROL
// =================================================================
function StatisticalProcessControl(props) {
    var d = props.data, m = props.models, dr = props.dateRange;
    var selFac = React.useState(d.facilities[0].id); var selectedFac = selFac[0]; var setSelectedFac = selFac[1];
    var narrative = NarrativeEngine.generateSPCNarrative(d.facilities, m, dr);
    var cusum = m.cusum[selectedFac];
    var reg = m.regression[selectedFac];
    var selF = d.facilities.find(function (f) { return f.id === selectedFac; });
    var facSelector = React.createElement('div', { className: 'select-wrapper' },
        React.createElement('select', { className: 'select-input', value: selectedFac, onChange: function (e) { setSelectedFac(e.target.value); } },
            d.facilities.map(function (f) { return React.createElement('option', { key: f.id, value: f.id }, f.name); })
        )
    );

    // Correlation heatmap data
    var corrData = reg ? reg.correlations : null;
    var corrVars = corrData ? corrData.sorted.map(function (c) { return c.variable; }) : [];
    var corrVals = corrData ? corrData.sorted.map(function (c) { return c.correlation; }) : [];

    return React.createElement('div', null,
        React.createElement('div', { className: 'section-header' },
            React.createElement('h2', { className: 'heading-section' }, 'Statistical Process Control'),
            React.createElement('p', { className: 'section-tagline' }, 'CUSUM analysis, trend decomposition, and root cause correlation')
        ),
        React.createElement('div', { className: 'flex-row mb-lg' }, facSelector,
            React.createElement('div', { className: 'text-body-sm', style: { color: '#4B5563' } }, 'CUSUM detects gradual process shifts that simple threshold alerts miss.')
        ),
        React.createElement(Section, null,
            React.createElement('div', { className: 'card card-no-hover card-chart' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'CUSUM Control Chart \u2014 ' + (selF ? selF.name : ''))),
                cusum ? React.createElement(PlotlyChart, {
                    data: [
                        { y: cusum.cPlus, name: 'C+ (Upper CUSUM)', type: 'scatter', mode: 'lines', line: { color: '#DB0A40', width: 2 } },
                        { y: cusum.cMinus, name: 'C- (Lower CUSUM)', type: 'scatter', mode: 'lines', line: { color: '#1E3A5F', width: 2 } }
                    ], layout: {
                        height: 350, yaxis: { title: 'CUSUM Statistic' }, shapes: [
                            { type: 'line', y0: cusum.h, y1: cusum.h, x0: 0, x1: 1, xref: 'paper', line: { color: '#EF4444', width: 1, dash: 'dash' } },
                            { type: 'line', y0: -cusum.h, y1: -cusum.h, x0: 0, x1: 1, xref: 'paper', line: { color: '#EF4444', width: 1, dash: 'dash' } }
                        ], annotations: cusum.breaches.slice(0, 2).map(function (b) {
                            return { x: b.index, y: b.value, text: 'SHIFT', showarrow: true, arrowcolor: '#EF4444', font: { color: '#EF4444', size: 11 } };
                        }).concat([{ x: 1, xref: 'paper', y: cusum.h, text: 'h = ' + NarrativeEngine.round(cusum.h, 2), showarrow: false, font: { color: '#EF4444', size: 10 }, xanchor: 'right' }])
                    }
                }) : null
            )
        ),
        reg ? React.createElement(Section, { className: 'mt-xl grid-charts-2x' },
            React.createElement('div', { className: 'card card-no-hover card-chart' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Trend Decomposition')),
                React.createElement(PlotlyChart, {
                    data: [
                        { y: selF.rejectionRate, name: 'Actual', type: 'scatter', mode: 'lines', line: { color: '#C0C0C0', width: 1 } },
                        { y: reg.regression.trendLine, name: 'Trend', type: 'scatter', mode: 'lines', line: { color: '#DB0A40', width: 2 } },
                        { y: reg.regression.seasonal, name: 'Seasonal', type: 'scatter', mode: 'lines', line: { color: '#1E3A5F', width: 2 }, yaxis: 'y2' }
                    ], layout: { height: 350, yaxis: { title: 'Rejection Rate %' }, yaxis2: { title: 'Seasonal', overlaying: 'y', side: 'right', gridcolor: 'transparent' }, annotations: [{ x: 0.02, y: 1, xref: 'paper', yref: 'paper', text: 'R\u00B2 = ' + reg.regression.rSquared + ' | Trend: ' + reg.regression.trendCoefficient + '/mo' + (reg.regression.trendSignificant ? ' (sig.)' : ''), showarrow: false, font: { color: '#4B5563', size: 11, family: 'DM Sans, sans-serif' }, xanchor: 'left', yanchor: 'top' }] }
                })
            ),
            React.createElement('div', { className: 'card card-no-hover card-chart' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Root Cause Correlation')),
                React.createElement(PlotlyChart, {
                    data: [{
                        y: corrVars, x: corrVals, type: 'bar', orientation: 'h',
                        marker: { color: corrVals.map(function (v) { return v > 0 ? '#DB0A40' : '#1E3A5F'; }) },
                        hovertemplate: '%{y}: r = %{x}<extra></extra>'
                    }], layout: { height: 350, margin: { l: 200 }, xaxis: { title: 'Pearson r', range: [-1, 1] } }
                })
            )
        ) : null,
        React.createElement(Section, { className: 'mt-xl' },
            React.createElement(NarrativeBlock, { label: 'SPC ANALYSIS', text: narrative })
        )
    );
}

// =================================================================
// SECTION 6: REPORTING & GOVERNANCE
// =================================================================
function ReportingGovernance(props) {
    var d = props.data, m = props.models, dr = props.dateRange;
    var narrative = NarrativeEngine.generateGovernanceNarrative(m);
    var govData = NarrativeEngine.generateModelGovernanceData(m);
    var dqData = NarrativeEngine.generateDataQualityData();
    var modalOpen = React.useState(false); var showModal = modalOpen[0]; var setShowModal = modalOpen[1];
    var reportType = React.useState('executive'); var rType = reportType[0]; var setRType = reportType[1];
    var reportFac = React.useState('all'); var rFac = reportFac[0]; var setRFac = reportFac[1];
    var reportSections = React.useState(null); var rSections = reportSections[0]; var setRSections = reportSections[1];

    function genReport() {
        var sections = NarrativeEngine.generateReport(rType, rFac, d.facilities, d.suppliers, m, dr);
        setRSections(sections);
        setShowModal(true);
    }

    function renderReport(sections) {
        if (!sections) return null;
        return sections.map(function (sec, i) {
            if (sec.type === 'header') return React.createElement('div', { key: i }, React.createElement('h1', null, sec.title), React.createElement('p', { className: 'report-date' }, 'Generated: ' + sec.date + ' | Period: ' + sec.period + ' | Scope: ' + sec.scope));
            if (sec.type === 'kpi_table') return React.createElement('div', { key: i }, React.createElement('h2', null, sec.title), React.createElement('table', null, React.createElement('thead', null, React.createElement('tr', null, React.createElement('th', null, 'Metric'), React.createElement('th', null, 'Value'), React.createElement('th', null, 'Change'))), React.createElement('tbody', null, sec.data.map(function (r, j) { return React.createElement('tr', { key: j }, React.createElement('td', null, r.metric), React.createElement('td', null, r.value), React.createElement('td', null, r.delta)); }))));
            if (sec.type === 'narrative') return React.createElement('div', { key: i }, React.createElement('h2', null, sec.title), React.createElement('p', { dangerouslySetInnerHTML: { __html: sec.content } }));
            if (sec.type === 'risk_table') return React.createElement('div', { key: i }, React.createElement('h2', null, sec.title), React.createElement('table', null, React.createElement('thead', null, React.createElement('tr', null, React.createElement('th', null, 'Entity'), React.createElement('th', null, 'Score'), React.createElement('th', null, 'Level'))), React.createElement('tbody', null, sec.facilities.concat(sec.suppliers).map(function (r, j) { return React.createElement('tr', { key: j }, React.createElement('td', null, r.facilityName || r.supplierName), React.createElement('td', null, r.riskScore + '/100'), React.createElement('td', null, r.riskLevel)); }))));
            if (sec.type === 'recommendations') return React.createElement('div', { key: i }, React.createElement('h2', null, sec.title), React.createElement('ul', null, sec.items.map(function (it, j) { return React.createElement('li', { key: j }, it); })));
            return null;
        });
    }

    return React.createElement('div', null,
        React.createElement('div', { className: 'section-header' },
            React.createElement('h2', { className: 'heading-section' }, 'Reporting & Data Governance'),
            React.createElement('p', { className: 'section-tagline' }, 'Automated reporting, model monitoring, and data quality oversight')
        ),
        React.createElement(Section, null,
            React.createElement('div', { className: 'card card-no-hover' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Report Generator')),
                React.createElement('div', { className: 'flex-row gap-md', style: { flexWrap: 'wrap' } },
                    React.createElement('div', { className: 'select-wrapper' }, React.createElement('select', { className: 'select-input', value: rType, onChange: function (e) { setRType(e.target.value); } }, React.createElement('option', { value: 'executive' }, 'Executive Summary'), React.createElement('option', { value: 'facility' }, 'Facility Deep Dive'), React.createElement('option', { value: 'supplier' }, 'Supplier Review'), React.createElement('option', { value: 'predictive' }, 'Predictive Risk Report'))),
                    React.createElement('div', { className: 'select-wrapper' }, React.createElement('select', { className: 'select-input', value: rFac, onChange: function (e) { setRFac(e.target.value); } }, React.createElement('option', { value: 'all' }, 'All Facilities'), d.facilities.map(function (f) { return React.createElement('option', { key: f.id, value: f.id }, f.name); }))),
                    React.createElement('button', { className: 'btn btn-primary', onClick: genReport }, 'Generate Report')
                )
            )
        ),
        React.createElement(Section, { className: 'mt-xl' },
            React.createElement('div', { className: 'card card-no-hover' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Model Governance Panel')),
                React.createElement('div', { className: 'data-table-container' },
                    React.createElement('table', { className: 'data-table' },
                        React.createElement('thead', null, React.createElement('tr', null, ['Model', 'Type', 'Performance', 'Data', 'Status'].map(function (h) { return React.createElement('th', { key: h }, h); }))),
                        React.createElement('tbody', null, govData.map(function (g, i) {
                            return React.createElement('tr', { key: i },
                                React.createElement('td', { style: { color: '#0D1117', fontWeight: 600 } }, g.name),
                                React.createElement('td', null, g.type),
                                React.createElement('td', { className: 'text-caption' }, g.metric),
                                React.createElement('td', null, g.dataFreshness),
                                React.createElement('td', null, React.createElement('span', { className: 'flex-row gap-xs' }, React.createElement('span', { className: 'status-dot status-dot-' + g.status }), g.statusLabel))
                            );
                        }))
                    )
                )
            )
        ),
        React.createElement(Section, { className: 'mt-xl' },
            React.createElement('div', { className: 'card card-no-hover' },
                React.createElement('div', { className: 'card-header' }, React.createElement('h3', { className: 'card-title' }, 'Data Quality Monitor')),
                React.createElement('div', { className: 'data-table-container' },
                    React.createElement('table', { className: 'data-table' },
                        React.createElement('thead', null, React.createElement('tr', null, ['Source', 'Completeness', 'Last Update', 'Freshness', 'Flags'].map(function (h) { return React.createElement('th', { key: h }, h); }))),
                        React.createElement('tbody', null, dqData.map(function (dq, i) {
                            return React.createElement('tr', { key: i },
                                React.createElement('td', { style: { color: '#0D1117', fontWeight: 600 } }, dq.source),
                                React.createElement('td', { className: 'table-cell-number ' + (dq.completeness < 95 ? 'table-cell-warning' : 'table-cell-success') }, dq.completeness + '%'),
                                React.createElement('td', null, dq.lastUpdate),
                                React.createElement('td', null, React.createElement('span', { className: 'flex-row gap-xs' }, React.createElement('span', { className: 'status-dot status-dot-' + dq.freshness }), dq.freshnessLabel)),
                                React.createElement('td', { className: 'text-caption', style: { color: dq.flags !== 'None' ? '#F59E0B' : '#6B7280' } }, dq.flags)
                            );
                        }))
                    )
                )
            )
        ),
        React.createElement(Section, { className: 'mt-xl' },
            React.createElement(NarrativeBlock, { label: 'GOVERNANCE STATUS', text: narrative })
        ),
        React.createElement(Modal, {
            open: showModal, onClose: function () { setShowModal(false); }, title: 'Report Preview',
            footer: React.createElement(React.Fragment, null,
                React.createElement('button', { className: 'btn btn-secondary', onClick: function () { setShowModal(false); } }, 'Close'),
                React.createElement('button', { className: 'btn btn-primary', onClick: function () { window.print(); } }, 'Download PDF')
            )
        }, React.createElement('div', { className: 'report-preview' }, renderReport(rSections)))
    );
}

// =================================================================
// LANDING PAGE (GATEWAY)
// =================================================================
function LandingPage(props) {
    var m = props.models;
    var d = props.data;
    var onEnter = props.onEnter;

    // Aggregated stats
    var qs = 0, rej = 0, alertsCount = 0, suppRisk = 0;
    if (m && m.facilityScorecard && m.facilityScorecard.length > 0) {
        qs = m.facilityScorecard.reduce(function (acc, val) { return acc + val.compositeScore; }, 0) / m.facilityScorecard.length;
    }
    if (m && m.forecasts && m.forecasts.rejectionRate) {
        var rrCount = 0;
        for (var key in m.forecasts.rejectionRate) {
            var f = m.forecasts.rejectionRate[key];
            if (f && f.forecast && f.forecast.length > 0) {
                rej += f.forecast[0]; rrCount++;
            }
        }
        if (rrCount > 0) rej /= rrCount;
    }
    if (m && m.anomaly && m.anomaly.results) {
        alertsCount = m.anomaly.results.filter(function (r) { return r && r.isAnomaly; }).length;
    }
    if (m && m.supplierScorecard && m.supplierScorecard.length > 0) {
        suppRisk = m.supplierScorecard.reduce(function (acc, val) { return acc + val.compositeScore; }, 0) / m.supplierScorecard.length;
    }

    var qsRef = useAnimatedNumber(qs || 82.4, 2000);
    var rejRef = useAnimatedNumber(rej || 1.8, 2000);
    var alertsRef = useAnimatedNumber(alertsCount || 3, 2000);
    var suppRiskRef = useAnimatedNumber(suppRisk || 76.5, 2000);

    // Dynamic alert level calculation
    var highestRisk = 0;
    if (m && m.facilityRisk && m.facilityRisk.length > 0) {
        highestRisk = Math.max.apply(null, m.facilityRisk.map(function (r) { return r.riskScore; }));
    }
    var alertDotClass = highestRisk > 60 ? 'dot-red' : highestRisk > 30 ? 'dot-amber' : 'dot-green';

    // Hardcoded facility locations for the SVG map overlay
    // Salzburg, Glendale, Burapha, Nzoia, Sao Paulo, sixth (Sydney)
    var mapSpots = [
        { id: 'f1', cx: '48%', cy: '35%', name: 'Salzburg', risk: 85 },
        { id: 'f2', cx: '22%', cy: '42%', name: 'Glendale', risk: 65 },
        { id: 'f3', cx: '75%', cy: '50%', name: 'Burapha', risk: 30 },
        { id: 'f4', cx: '55%', cy: '60%', name: 'Nzoia', risk: 45 },
        { id: 'f5', cx: '32%', cy: '72%', name: 'Sao Paulo', risk: 70 },
        { id: 'f6', cx: '85%', cy: '80%', name: 'Sydney', risk: 90 }
    ];

    if (m && m.facilityRisk && m.facilityRisk.length > 0) {
        m.facilityRisk.forEach(function (r, i) {
            if (mapSpots[i]) mapSpots[i].risk = r.riskScore || 50;
        });
    }

    function getSpotStyle(risk) {
        var isHigh = risk > 60;
        var color = isHigh ? '#CC0033' : '#059669';
        var dur = isHigh ? '1.2s' : '3s';
        return { color: color, dur: dur };
    }

    return React.createElement('div', { className: 'landing-wrapper' },
        React.createElement('div', { className: 'landing-nav' },
            React.createElement('div', { className: 'landing-nav-left' },
                React.createElement('img', { src: 'assets/redbull-logo.png.png', alt: 'Red Bull', className: 'landing-logo' }),
                React.createElement('span', { className: 'landing-wordmark' }, 'QPI')
            ),
            React.createElement('div', { className: 'landing-nav-right' },
                React.createElement('button', { className: 'landing-btn-enter', onClick: function () { onEnter('executive'); } }, 'Enter Dashboard')
            )
        ),

        React.createElement('div', { className: 'landing-split' },
            React.createElement('div', { className: 'landing-left' },
                React.createElement('video', {
                    className: 'landing-video', src: 'assets/landing-video.mp4',
                    muted: true, autoPlay: true, loop: true, playsInline: true
                })
            ),

            React.createElement('div', { className: 'landing-right' },
                React.createElement('div', { className: 'landing-glass-panel' },
                    React.createElement('div', { className: 'landing-header animate-in-delay-1' },
                        React.createElement('h1', { className: 'landing-title' }, 'QUALITY PERFORMANCE INTELLIGENCE'),
                        React.createElement('h2', { className: 'landing-subtitle' }, 'Global Operations \u2014 6 Facilities \u2014 8 Suppliers \u2014 10 Active Models')
                    ),

                    React.createElement('div', { className: 'landing-kpi-strip mb-2xl animate-in-delay-2' },
                        React.createElement('div', { className: 'landing-kpi-item' },
                            React.createElement('div', { className: 'landing-kpi-val text-success', ref: qsRef }, '0'),
                            React.createElement('div', { className: 'landing-kpi-lbl' }, 'Overall Quality')
                        ),
                        React.createElement('div', { className: 'landing-kpi-item' },
                            React.createElement('div', { className: 'landing-kpi-val text-warning', ref: rejRef }, '0'),
                            React.createElement('div', { className: 'landing-kpi-lbl' }, 'Avg Rejection')
                        ),
                        React.createElement('div', { className: 'landing-kpi-item' },
                            React.createElement('div', { className: 'landing-kpi-val text-danger', ref: alertsRef }, '0'),
                            React.createElement('div', { className: 'landing-kpi-lbl' }, 'Active Alerts')
                        ),
                        React.createElement('div', { className: 'landing-kpi-item' },
                            React.createElement('div', { className: 'landing-kpi-val text-primary', ref: suppRiskRef }, '0'),
                            React.createElement('div', { className: 'landing-kpi-lbl' }, 'Supplier Index')
                        )
                    ),

                    React.createElement('div', { className: 'landing-portal-grid mb-xl' },
                        React.createElement('div', { className: 'landing-portal-card stagger-1', onClick: function () { onEnter('executive'); } },
                            React.createElement('div', { className: 'portal-icon' },
                                React.createElement('svg', { width: '24', height: '24', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '2' }, React.createElement('path', { d: 'M18 20V10M12 20V4M6 20v-6' }))
                            ),
                            React.createElement('div', { className: 'portal-title' }, 'Executive Overview'),
                            React.createElement('div', { className: 'portal-desc' }, 'Aggregated global metrics and strategic insights'),
                            React.createElement('div', { className: 'portal-arrow' }, '\u2192')
                        ),
                        React.createElement('div', { className: 'landing-portal-card stagger-2', onClick: function () { onEnter('facility'); } },
                            React.createElement('div', { className: 'portal-icon' },
                                React.createElement('svg', { width: '24', height: '24', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '2' }, React.createElement('path', { d: 'M2 20h20M4 20v-5a2 2 0 012-2h12a2 2 0 012 2v5M8 6h8M8 10h8' }))
                            ),
                            React.createElement('div', { className: 'portal-title' }, 'Facility Performance'),
                            React.createElement('div', { className: 'portal-desc' }, 'Plant-level quality, yield, and DPM tracking'),
                            React.createElement('div', { className: 'portal-arrow' }, '\u2192')
                        ),
                        React.createElement('div', { className: 'landing-portal-card stagger-3', onClick: function () { onEnter('supplier'); } },
                            React.createElement('div', { className: 'portal-icon' },
                                React.createElement('svg', { width: '24', height: '24', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '2' }, React.createElement('path', { d: 'M13.73 21a2 2 0 0 1-3.46 0l-8-14a2 2 0 0 1 1.73-3h16a2 2 0 0 1 1.73 3l-8 14z' }))
                            ),
                            React.createElement('div', { className: 'portal-title' }, 'Supplier Risk'),
                            React.createElement('div', { className: 'portal-desc' }, 'Vendor scorecards and incoming material quality'),
                            React.createElement('div', { className: 'portal-arrow' }, '\u2192')
                        ),
                        React.createElement('div', { className: 'landing-portal-card stagger-4', onClick: function () { onEnter('predictive'); } },
                            React.createElement('div', { className: 'portal-icon' },
                                React.createElement('svg', { width: '24', height: '24', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '2' }, React.createElement('path', { d: 'M3 3v18h18M3 14l6-6 4 4 8-8' }))
                            ),
                            React.createElement('div', { className: 'portal-title' }, 'Predictive Analytics'),
                            React.createElement('div', { className: 'portal-desc' }, 'Holt-Winters forecasts and time-to-breach models'),
                            React.createElement('div', { className: 'portal-arrow' }, '\u2192')
                        )
                    ),

                    React.createElement('div', { className: 'landing-sys-status animate-in-delay-5' },
                        React.createElement('div', { className: 'sys-status-label' }, 'SYSTEM STATUS:'),
                        React.createElement('div', { className: 'sys-status-item' },
                            React.createElement('div', { className: 'sys-dot dot-green' }), 'Models Active'
                        ),
                        React.createElement('div', { className: 'sys-status-item' },
                            React.createElement('div', { className: 'sys-dot dot-green-solid' }), 'Data Freshness'
                        ),
                        React.createElement('div', { className: 'sys-status-item' },
                            React.createElement('div', { className: 'sys-dot ' + alertDotClass }), 'Alert Level'
                        ),
                        React.createElement('div', { className: 'landing-creator' }, 'CREATED BY MOHAMMED KAIF AHMED')
                    )
                )
            )
        )
    );
}

// =================================================================
// MAIN APP COMPONENT
// =================================================================
function App() {
    var landState = React.useState(true); var isLanding = landState[0]; var setIsLanding = landState[1];
    var tabState = React.useState('executive'); var activeTab = tabState[0]; var setActiveTab = tabState[1];
    var drState = React.useState('full'); var dateRange = drState[0]; var setDateRange = drState[1];
    var dataRef = React.useRef(null);
    var modelsRef = React.useRef(null);

    // Generate data once
    if (!dataRef.current) {
        dataRef.current = {
            facilities: RedBullData.generateFacilityData(),
            suppliers: RedBullData.generateSupplierData()
        };
        console.log('Data generated:', dataRef.current);
    }
    if (!modelsRef.current) {
        modelsRef.current = RedBullModels.runAllModels(dataRef.current.facilities, dataRef.current.suppliers);
        console.log('Models computed:', modelsRef.current);
    }

    var data = dataRef.current;
    var models = modelsRef.current;

    function handleEnter(tabId) {
        setActiveTab(tabId);
        setIsLanding(false);
        window.scrollTo({ top: 0, behavior: 'instant' });
    }

    function handleTabChange(tab) {
        setActiveTab(tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Tab content mapping
    var tabContent = {
        executive: React.createElement(ExecutiveSummary, { data: data, models: models, dateRange: dateRange, onTabChange: handleTabChange }),
        facility: React.createElement(FacilityPerformance, { data: data, models: models, dateRange: dateRange }),
        supplier: React.createElement(SupplierScorecard, { data: data, models: models, dateRange: dateRange }),
        predictive: React.createElement(PredictiveAnalytics, { data: data, models: models, dateRange: dateRange }),
        spc: React.createElement(StatisticalProcessControl, { data: data, models: models, dateRange: dateRange }),
        governance: React.createElement(ReportingGovernance, { data: data, models: models, dateRange: dateRange })
    };

    if (isLanding) {
        return React.createElement(LandingPage, { models: models, data: data, onEnter: handleEnter });
    }

    return React.createElement(React.Fragment, null,
        React.createElement(NavBar, {
            activeTab: activeTab,
            onTabChange: handleTabChange,
            dateRange: dateRange,
            onDateRangeChange: setDateRange,
            onNavigateHome: function () {
                setIsLanding(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        }),
        React.createElement('main', { className: 'main-content' },
            React.createElement(TabTransition, { tabKey: activeTab },
                tabContent[activeTab]
            )
        ),
        React.createElement(AppFooter)
    );
}

// =================================================================
// MOUNT APPLICATION
// =================================================================
var root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(App));
