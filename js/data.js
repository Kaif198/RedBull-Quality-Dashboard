// =====================================================================
// RED BULL QUALITY PERFORMANCE INTELLIGENCE PLATFORM
// Data Generation Module
// =====================================================================
// This module generates ALL synthetic data used by the platform.
// It uses a seeded pseudo-random number generator (LCG) so the
// dashboard renders identically on every page load.
//
// Data covers:
//   - 6 global production facilities (24 months of monthly data)
//   - 8 key suppliers (24 months of monthly data)
//
// Each facility/supplier has a unique "character" — trending up,
// stable, declining, etc. — so the ML models have realistic
// patterns to detect.
// =====================================================================

var RedBullData = (function () {
    'use strict';

    // =================================================================
    // SEEDED PSEUDO-RANDOM NUMBER GENERATOR (LCG)
    // =================================================================
    // Linear Congruential Generator with the same parameters as
    // Numerical Recipes.  Produces identical sequences for the same
    // seed on every page load.
    // =================================================================
    var _seed = 42;

    function seedRandom(s) {
        _seed = s;
    }

    function random() {
        // LCG parameters (Numerical Recipes)
        _seed = (_seed * 1664525 + 1013904223) & 0xFFFFFFFF;
        return (_seed >>> 0) / 0xFFFFFFFF;
    }

    // Gaussian (normal) random via Box-Muller transform
    // Returns value with mean 0, std dev 1
    var _hasSpare = false;
    var _spare = 0;

    function gaussianRandom() {
        if (_hasSpare) {
            _hasSpare = false;
            return _spare;
        }
        var u, v, s;
        do {
            u = random() * 2 - 1;
            v = random() * 2 - 1;
            s = u * u + v * v;
        } while (s >= 1 || s === 0);

        s = Math.sqrt(-2.0 * Math.log(s) / s);
        _spare = v * s;
        _hasSpare = true;
        return u * s;
    }

    // Normal distribution with specified mean and std dev
    function normalRandom(mean, stdDev) {
        return mean + gaussianRandom() * stdDev;
    }

    // Clamp a value between min and max
    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    // Generate a smooth trend line (base + linear trend + seasonal + noise)
    function generateTimeSeries(config) {
        var base = config.base;
        var trend = config.trend || 0;              // per-month linear change
        var seasonalAmp = config.seasonalAmp || 0;  // amplitude of seasonal wave
        var seasonalPhase = config.seasonalPhase || 0;
        var noiseStd = config.noiseStd || 0.3;
        var months = config.months || 24;
        var minVal = config.min !== undefined ? config.min : -Infinity;
        var maxVal = config.max !== undefined ? config.max : Infinity;
        var anomalyMonth = config.anomalyMonth;     // optional: inject a spike
        var anomalyMagnitude = config.anomalyMagnitude || 0;

        var series = [];
        for (var t = 0; t < months; t++) {
            var value = base
                + trend * t
                + seasonalAmp * Math.sin(2 * Math.PI * (t + seasonalPhase) / 12)
                + normalRandom(0, noiseStd);

            // Inject anomaly at specified month
            if (anomalyMonth !== undefined && t === anomalyMonth) {
                value += anomalyMagnitude;
            }

            series.push(clamp(value, minVal, maxVal));
        }
        return series;
    }

    // Convenience: round all values in an array to N decimal places
    function roundSeries(series, decimals) {
        var factor = Math.pow(10, decimals);
        return series.map(function (v) { return Math.round(v * factor) / factor; });
    }

    // Generate month labels for the last 24 months ending at current date context
    function generateMonthLabels(count) {
        var months = [
            'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
        ];
        var labels = [];
        // Start 24 months back from "March 2026" (the reference date)
        var startYear = 2024;
        var startMonth = 3; // April 2024 (0-indexed would be 3)
        for (var i = 0; i < count; i++) {
            var m = (startMonth + i) % 12;
            var y = startYear + Math.floor((startMonth + i) / 12);
            labels.push(months[m] + ' ' + y);
        }
        return labels;
    }


    // =================================================================
    // FACILITY DEFINITIONS
    // =================================================================
    var facilityConfigs = [
        {
            id: 'salzburg',
            name: 'Salzburg',
            location: 'Austria',
            flag: '\u{1F1E6}\u{1F1F9}',
            character: 'Top performer, stable, slight improvement trend',
            batchVolumeBase: 14000,
            firstPassYield: { base: 98.2, trend: 0.02, seasonalAmp: 0.3, noiseStd: 0.2 },
            rejectionRate: { base: 1.0, trend: -0.01, seasonalAmp: 0.15, noiseStd: 0.12 },
            dpm: { base: 800, trend: -5, seasonalAmp: 40, noiseStd: 30 },
            complaintRate: { base: 0.18, trend: -0.002, seasonalAmp: 0.02, noiseStd: 0.015 },
            mttr: { base: 3.0, trend: -0.05, seasonalAmp: 0.3, noiseStd: 0.3 }
        },
        {
            id: 'langkampfen',
            name: 'Langkampfen',
            location: 'Austria',
            flag: '\u{1F1E6}\u{1F1F9}',
            character: 'Strong, stable with minor seasonal variation',
            batchVolumeBase: 13000,
            firstPassYield: { base: 97.5, trend: 0.01, seasonalAmp: 0.4, noiseStd: 0.25 },
            rejectionRate: { base: 1.4, trend: 0.0, seasonalAmp: 0.2, noiseStd: 0.15 },
            dpm: { base: 1100, trend: 0, seasonalAmp: 60, noiseStd: 40 },
            complaintRate: { base: 0.22, trend: 0.0, seasonalAmp: 0.03, noiseStd: 0.018 },
            mttr: { base: 4.0, trend: 0.0, seasonalAmp: 0.4, noiseStd: 0.4 }
        },
        {
            id: 'gurnee',
            name: 'Gurnee',
            location: 'Illinois, USA',
            flag: '\u{1F1FA}\u{1F1F8}',
            character: 'Mid-tier, recent slight dip in Q4',
            batchVolumeBase: 12000,
            firstPassYield: { base: 96.5, trend: -0.03, seasonalAmp: 0.35, noiseStd: 0.3 },
            rejectionRate: { base: 2.0, trend: 0.025, seasonalAmp: 0.2, noiseStd: 0.18 },
            dpm: { base: 1800, trend: 10, seasonalAmp: 80, noiseStd: 60 },
            complaintRate: { base: 0.35, trend: 0.005, seasonalAmp: 0.03, noiseStd: 0.022 },
            mttr: { base: 6.0, trend: 0.05, seasonalAmp: 0.5, noiseStd: 0.5 }
        },
        {
            id: 'burapha',
            name: 'Burapha',
            location: 'Thailand',
            flag: '\u{1F1F9}\u{1F1ED}',
            character: 'Improving steadily over 12 months',
            batchVolumeBase: 10000,
            firstPassYield: { base: 95.5, trend: 0.08, seasonalAmp: 0.25, noiseStd: 0.35 },
            rejectionRate: { base: 2.8, trend: -0.05, seasonalAmp: 0.18, noiseStd: 0.2 },
            dpm: { base: 2500, trend: -30, seasonalAmp: 50, noiseStd: 50 },
            complaintRate: { base: 0.45, trend: -0.008, seasonalAmp: 0.025, noiseStd: 0.025 },
            mttr: { base: 8.0, trend: -0.1, seasonalAmp: 0.4, noiseStd: 0.6 }
        },
        {
            id: 'nzoia',
            name: 'Nzoia',
            location: 'Kenya',
            flag: '\u{1F1F0}\u{1F1EA}',
            character: 'Stable mid-range, one spike anomaly in month 8',
            batchVolumeBase: 8500,
            firstPassYield: { base: 96.0, trend: 0.0, seasonalAmp: 0.3, noiseStd: 0.3, anomalyMonth: 7, anomalyMagnitude: -2.0 },
            rejectionRate: { base: 2.2, trend: 0.0, seasonalAmp: 0.15, noiseStd: 0.18, anomalyMonth: 7, anomalyMagnitude: 1.5 },
            dpm: { base: 2000, trend: 0, seasonalAmp: 60, noiseStd: 55, anomalyMonth: 7, anomalyMagnitude: 800 },
            complaintRate: { base: 0.40, trend: 0.0, seasonalAmp: 0.02, noiseStd: 0.02, anomalyMonth: 9, anomalyMagnitude: 0.2 },
            mttr: { base: 7.0, trend: 0.0, seasonalAmp: 0.5, noiseStd: 0.5 }
        },
        {
            id: 'saopaulo',
            name: 'Sao Paulo',
            location: 'Brazil',
            flag: '\u{1F1E7}\u{1F1F7}',
            character: 'Declining trend - problem facility the models should flag',
            batchVolumeBase: 11000,
            firstPassYield: { base: 96.8, trend: -0.12, seasonalAmp: 0.4, noiseStd: 0.35 },
            rejectionRate: { base: 1.5, trend: 0.08, seasonalAmp: 0.2, noiseStd: 0.2 },
            dpm: { base: 1400, trend: 40, seasonalAmp: 70, noiseStd: 55 },
            complaintRate: { base: 0.28, trend: 0.012, seasonalAmp: 0.03, noiseStd: 0.02 },
            mttr: { base: 5.0, trend: 0.15, seasonalAmp: 0.4, noiseStd: 0.5 }
        }
    ];

    // =================================================================
    // SUPPLIER DEFINITIONS
    // =================================================================
    var supplierConfigs = [
        {
            id: 'alpine',
            name: 'Alpine Ingredients GmbH',
            type: 'Raw Ingredients',
            character: 'Top tier, consistent',
            qualityScore: { base: 94, trend: 0.05, seasonalAmp: 1.0, noiseStd: 0.8 },
            defectRate: { base: 0.5, trend: -0.005, seasonalAmp: 0.05, noiseStd: 0.04 },
            otdRate: { base: 98.0, trend: 0.02, seasonalAmp: 0.3, noiseStd: 0.3 },
            ncrCount: { base: 0.3, trend: 0.0, seasonalAmp: 0.1, noiseStd: 0.2 },
            lotAcceptance: { base: 99.0, trend: 0.01, seasonalAmp: 0.2, noiseStd: 0.2 },
            volume: { base: 350, trend: 2, seasonalAmp: 15, noiseStd: 10 }
        },
        {
            id: 'taurine',
            name: 'Taurine Solutions AG',
            type: 'Taurine Supply',
            character: 'Strong, minor seasonal variation',
            qualityScore: { base: 91, trend: 0.03, seasonalAmp: 1.5, noiseStd: 1.0 },
            defectRate: { base: 0.8, trend: 0.0, seasonalAmp: 0.08, noiseStd: 0.06 },
            otdRate: { base: 97.0, trend: 0.0, seasonalAmp: 0.5, noiseStd: 0.4 },
            ncrCount: { base: 0.5, trend: 0.0, seasonalAmp: 0.15, noiseStd: 0.3 },
            lotAcceptance: { base: 98.5, trend: 0.0, seasonalAmp: 0.3, noiseStd: 0.3 },
            volume: { base: 200, trend: 1, seasonalAmp: 10, noiseStd: 8 }
        },
        {
            id: 'eurocan',
            name: 'EuroCan Packaging',
            type: 'Can/Packaging',
            character: 'Good, stable',
            qualityScore: { base: 89, trend: 0.02, seasonalAmp: 1.0, noiseStd: 1.2 },
            defectRate: { base: 1.2, trend: 0.0, seasonalAmp: 0.1, noiseStd: 0.08 },
            otdRate: { base: 96.5, trend: 0.01, seasonalAmp: 0.4, noiseStd: 0.5 },
            ncrCount: { base: 0.8, trend: 0.0, seasonalAmp: 0.2, noiseStd: 0.3 },
            lotAcceptance: { base: 97.5, trend: 0.01, seasonalAmp: 0.3, noiseStd: 0.3 },
            volume: { base: 480, trend: 3, seasonalAmp: 20, noiseStd: 15 }
        },
        {
            id: 'pacific',
            name: 'Pacific Flavour Co.',
            type: 'Flavour Compounds',
            character: 'Mid-tier, slight improvement',
            qualityScore: { base: 83, trend: 0.15, seasonalAmp: 1.2, noiseStd: 1.5 },
            defectRate: { base: 2.0, trend: -0.02, seasonalAmp: 0.12, noiseStd: 0.1 },
            otdRate: { base: 94.0, trend: 0.08, seasonalAmp: 0.5, noiseStd: 0.6 },
            ncrCount: { base: 1.2, trend: -0.02, seasonalAmp: 0.2, noiseStd: 0.4 },
            lotAcceptance: { base: 96.0, trend: 0.05, seasonalAmp: 0.4, noiseStd: 0.4 },
            volume: { base: 120, trend: 1, seasonalAmp: 8, noiseStd: 5 }
        },
        {
            id: 'novasugar',
            name: 'NovaSugar Trading',
            type: 'Sugar/Sweeteners',
            character: 'Mid-tier, stable',
            qualityScore: { base: 85, trend: 0.0, seasonalAmp: 1.0, noiseStd: 1.0 },
            defectRate: { base: 1.8, trend: 0.0, seasonalAmp: 0.1, noiseStd: 0.09 },
            otdRate: { base: 95.0, trend: 0.0, seasonalAmp: 0.4, noiseStd: 0.5 },
            ncrCount: { base: 1.0, trend: 0.0, seasonalAmp: 0.15, noiseStd: 0.3 },
            lotAcceptance: { base: 97.0, trend: 0.0, seasonalAmp: 0.3, noiseStd: 0.3 },
            volume: { base: 300, trend: 0, seasonalAmp: 12, noiseStd: 10 }
        },
        {
            id: 'citrus',
            name: 'Citrus Global S.A.',
            type: 'Citrus Extracts',
            character: 'Acceptable, occasional quality dips',
            qualityScore: { base: 80, trend: -0.05, seasonalAmp: 2.0, noiseStd: 1.8 },
            defectRate: { base: 2.5, trend: 0.02, seasonalAmp: 0.2, noiseStd: 0.15 },
            otdRate: { base: 93.0, trend: -0.05, seasonalAmp: 0.6, noiseStd: 0.7 },
            ncrCount: { base: 1.5, trend: 0.02, seasonalAmp: 0.25, noiseStd: 0.4 },
            lotAcceptance: { base: 95.5, trend: -0.03, seasonalAmp: 0.5, noiseStd: 0.5 },
            volume: { base: 150, trend: 0, seasonalAmp: 10, noiseStd: 8 }
        },
        {
            id: 'borealchem',
            name: 'BorealChem Ltd',
            type: 'Chemical Inputs',
            character: 'UNDERPERFORMER - declining trend, multiple NCRs',
            qualityScore: { base: 78, trend: -0.3, seasonalAmp: 1.5, noiseStd: 2.0 },
            defectRate: { base: 2.8, trend: 0.08, seasonalAmp: 0.15, noiseStd: 0.2 },
            otdRate: { base: 91.0, trend: -0.15, seasonalAmp: 0.5, noiseStd: 0.8 },
            ncrCount: { base: 2.0, trend: 0.08, seasonalAmp: 0.2, noiseStd: 0.5 },
            lotAcceptance: { base: 94.0, trend: -0.1, seasonalAmp: 0.5, noiseStd: 0.6 },
            volume: { base: 100, trend: -1, seasonalAmp: 5, noiseStd: 5 }
        },
        {
            id: 'asiapack',
            name: 'AsiaPack Industries',
            type: 'Secondary Packaging',
            character: 'UNDERPERFORMER - high defect rate, inconsistent delivery',
            qualityScore: { base: 75, trend: -0.2, seasonalAmp: 1.8, noiseStd: 2.5 },
            defectRate: { base: 3.5, trend: 0.06, seasonalAmp: 0.2, noiseStd: 0.25 },
            otdRate: { base: 88.0, trend: -0.2, seasonalAmp: 0.8, noiseStd: 1.0 },
            ncrCount: { base: 2.5, trend: 0.1, seasonalAmp: 0.3, noiseStd: 0.6 },
            lotAcceptance: { base: 92.0, trend: -0.15, seasonalAmp: 0.6, noiseStd: 0.7 },
            volume: { base: 180, trend: -1, seasonalAmp: 8, noiseStd: 6 }
        }
    ];

    // =================================================================
    // FACILITY DATA GENERATION
    // =================================================================
    function generateFacilityData() {
        seedRandom(42); // Reset seed for deterministic output
        _hasSpare = false;

        var monthLabels = generateMonthLabels(24);
        var facilities = [];

        for (var i = 0; i < facilityConfigs.length; i++) {
            var cfg = facilityConfigs[i];

            // Batch volume: random per month around base
            var batchVolume = [];
            for (var m = 0; m < 24; m++) {
                var vol = cfg.batchVolumeBase + normalRandom(0, 500);
                // Seasonal: higher volume in months 11-12 (holiday demand)
                if (m % 12 >= 10) vol += 800;
                batchVolume.push(Math.round(clamp(vol, 6000, 18000)));
            }

            // First Pass Yield
            var fpy = generateTimeSeries({
                base: cfg.firstPassYield.base,
                trend: cfg.firstPassYield.trend,
                seasonalAmp: cfg.firstPassYield.seasonalAmp,
                seasonalPhase: 6, // dip in summer (months 6-8)
                noiseStd: cfg.firstPassYield.noiseStd,
                months: 24,
                min: 90.0,
                max: 99.9,
                anomalyMonth: cfg.firstPassYield.anomalyMonth,
                anomalyMagnitude: cfg.firstPassYield.anomalyMagnitude
            });
            fpy = roundSeries(fpy, 2);

            // Batch Rejection Rate (inversely correlated with FPY)
            var rejection = generateTimeSeries({
                base: cfg.rejectionRate.base,
                trend: cfg.rejectionRate.trend,
                seasonalAmp: cfg.rejectionRate.seasonalAmp,
                seasonalPhase: 0, // peak in summer
                noiseStd: cfg.rejectionRate.noiseStd,
                months: 24,
                min: 0.3,
                max: 6.0,
                anomalyMonth: cfg.rejectionRate.anomalyMonth,
                anomalyMagnitude: cfg.rejectionRate.anomalyMagnitude
            });
            rejection = roundSeries(rejection, 2);

            // Defects Per Million
            var dpm = generateTimeSeries({
                base: cfg.dpm.base,
                trend: cfg.dpm.trend,
                seasonalAmp: cfg.dpm.seasonalAmp,
                seasonalPhase: 0,
                noiseStd: cfg.dpm.noiseStd,
                months: 24,
                min: 300,
                max: 6000,
                anomalyMonth: cfg.dpm.anomalyMonth,
                anomalyMagnitude: cfg.dpm.anomalyMagnitude
            });
            dpm = roundSeries(dpm, 0);

            // Customer Complaint Rate (lagging — use phase shift)
            var complaints = generateTimeSeries({
                base: cfg.complaintRate.base,
                trend: cfg.complaintRate.trend,
                seasonalAmp: cfg.complaintRate.seasonalAmp,
                seasonalPhase: -2, // lags 1-2 months
                noiseStd: cfg.complaintRate.noiseStd,
                months: 24,
                min: 0.08,
                max: 1.2,
                anomalyMonth: cfg.complaintRate.anomalyMonth,
                anomalyMagnitude: cfg.complaintRate.anomalyMagnitude
            });
            complaints = roundSeries(complaints, 3);

            // Mean Time to Resolution (days)
            var mttr = generateTimeSeries({
                base: cfg.mttr.base,
                trend: cfg.mttr.trend,
                seasonalAmp: cfg.mttr.seasonalAmp,
                seasonalPhase: 0,
                noiseStd: cfg.mttr.noiseStd,
                months: 24,
                min: 1.5,
                max: 18.0
            });
            mttr = roundSeries(mttr, 1);

            // Overall Quality Score (composite)
            var qualityScore = [];
            for (var m = 0; m < 24; m++) {
                // Normalize FPY: (fpy - 90) / 10 * 100 => 0-100 scale
                var fpyNorm = clamp((fpy[m] - 90) / 10, 0, 1) * 100;
                // Rejection: invert (lower is better). (6 - rejection) / 5.7 * 100
                var rejNorm = clamp((6 - rejection[m]) / 5.7, 0, 1) * 100;
                // Complaints: invert. (1.2 - complaint) / 1.12 * 100
                var compNorm = clamp((1.2 - complaints[m]) / 1.12, 0, 1) * 100;
                // Supplier quality placeholder (will be linked later), use 80 baseline
                var suppNorm = 80;

                var score = 0.40 * fpyNorm + 0.25 * rejNorm + 0.20 * compNorm + 0.15 * suppNorm;
                qualityScore.push(Math.round(clamp(score, 0, 100) * 10) / 10);
            }

            facilities.push({
                id: cfg.id,
                name: cfg.name,
                location: cfg.location,
                flag: cfg.flag,
                character: cfg.character,
                months: monthLabels,
                batchVolume: batchVolume,
                firstPassYield: fpy,
                rejectionRate: rejection,
                dpm: dpm,
                complaintRate: complaints,
                mttr: mttr,
                qualityScore: qualityScore
            });
        }

        return facilities;
    }


    // =================================================================
    // SUPPLIER DATA GENERATION
    // =================================================================
    function generateSupplierData() {
        seedRandom(12345); // Different seed for suppliers
        _hasSpare = false;

        var monthLabels = generateMonthLabels(24);
        var suppliers = [];

        for (var i = 0; i < supplierConfigs.length; i++) {
            var cfg = supplierConfigs[i];

            // Quality Score
            var qualityScore = generateTimeSeries({
                base: cfg.qualityScore.base,
                trend: cfg.qualityScore.trend,
                seasonalAmp: cfg.qualityScore.seasonalAmp,
                seasonalPhase: 6,
                noiseStd: cfg.qualityScore.noiseStd,
                months: 24,
                min: 40,
                max: 100
            });
            qualityScore = roundSeries(qualityScore, 1);

            // Incoming Defect Rate
            var defectRate = generateTimeSeries({
                base: cfg.defectRate.base,
                trend: cfg.defectRate.trend,
                seasonalAmp: cfg.defectRate.seasonalAmp,
                seasonalPhase: 0,
                noiseStd: cfg.defectRate.noiseStd,
                months: 24,
                min: 0.1,
                max: 8.0
            });
            defectRate = roundSeries(defectRate, 2);

            // On-Time Delivery Rate
            var otdRate = generateTimeSeries({
                base: cfg.otdRate.base,
                trend: cfg.otdRate.trend,
                seasonalAmp: cfg.otdRate.seasonalAmp,
                seasonalPhase: 6,
                noiseStd: cfg.otdRate.noiseStd,
                months: 24,
                min: 75,
                max: 100
            });
            otdRate = roundSeries(otdRate, 1);

            // Non-Conformance Reports (integer, 0-5)
            var ncrCount = generateTimeSeries({
                base: cfg.ncrCount.base,
                trend: cfg.ncrCount.trend,
                seasonalAmp: cfg.ncrCount.seasonalAmp,
                seasonalPhase: 0,
                noiseStd: cfg.ncrCount.noiseStd,
                months: 24,
                min: 0,
                max: 8
            });
            ncrCount = ncrCount.map(function (v) { return Math.round(clamp(v, 0, 8)); });

            // Lot Acceptance Rate
            var lotAcceptance = generateTimeSeries({
                base: cfg.lotAcceptance.base,
                trend: cfg.lotAcceptance.trend,
                seasonalAmp: cfg.lotAcceptance.seasonalAmp,
                seasonalPhase: 6,
                noiseStd: cfg.lotAcceptance.noiseStd,
                months: 24,
                min: 82,
                max: 100
            });
            lotAcceptance = roundSeries(lotAcceptance, 1);

            // Volume (tonnes/month)
            var volume = generateTimeSeries({
                base: cfg.volume.base,
                trend: cfg.volume.trend,
                seasonalAmp: cfg.volume.seasonalAmp,
                seasonalPhase: 6,
                noiseStd: cfg.volume.noiseStd,
                months: 24,
                min: 20,
                max: 600
            });
            volume = roundSeries(volume, 0);

            suppliers.push({
                id: cfg.id,
                name: cfg.name,
                type: cfg.type,
                character: cfg.character,
                months: monthLabels,
                qualityScore: qualityScore,
                defectRate: defectRate,
                otdRate: otdRate,
                ncrCount: ncrCount,
                lotAcceptance: lotAcceptance,
                volume: volume
            });
        }

        return suppliers;
    }


    // =================================================================
    // FACILITY-SUPPLIER LINKAGE
    // =================================================================
    // Each facility is primarily supplied by a subset of suppliers.
    // This is used by the correlation analysis in Model 4.
    var facilitySupplierMap = {
        salzburg:    ['alpine', 'taurine', 'eurocan'],
        langkampfen: ['alpine', 'taurine', 'eurocan', 'novasugar'],
        gurnee:      ['pacific', 'novasugar', 'eurocan', 'asiapack'],
        burapha:     ['pacific', 'novasugar', 'asiapack'],
        nzoia:       ['citrus', 'novasugar', 'borealchem'],
        saopaulo:    ['citrus', 'borealchem', 'asiapack']
    };


    // =================================================================
    // DATE RANGE FILTERING UTILITIES
    // =================================================================
    // The date range filter affects which slice of the 24-month data
    // is displayed. These helper functions return the appropriate
    // start and end indices.
    var dateRangeOptions = [
        { label: 'Last 30 Days',    value: 'last30',    months: 1 },
        { label: 'Last Quarter',    value: 'lastQ',     months: 3 },
        { label: 'Year to Date',    value: 'ytd',       months: 0 }, // calculated dynamically
        { label: 'Last 12 Months',  value: 'last12',    months: 12 },
        { label: 'Full History',    value: 'full',      months: 24 }
    ];

    function getDateRangeIndices(rangeValue, totalMonths) {
        totalMonths = totalMonths || 24;
        var rangeConfig = dateRangeOptions.find(function (o) { return o.value === rangeValue; });
        if (!rangeConfig) rangeConfig = dateRangeOptions[4]; // default to full

        var endIndex = totalMonths - 1;
        var startIndex;

        if (rangeConfig.value === 'ytd') {
            // Year to Date = first 3 months of current year (Jan-Mar 2026)
            // In our 24-month dataset Apr 2024 - Mar 2026, YTD = last 3 months
            startIndex = totalMonths - 3;
        } else {
            startIndex = Math.max(0, totalMonths - rangeConfig.months);
        }

        return { start: startIndex, end: endIndex + 1 }; // end is exclusive for slice
    }

    function sliceDataByRange(dataArray, rangeValue) {
        var indices = getDateRangeIndices(rangeValue, dataArray.length);
        return dataArray.slice(indices.start, indices.end);
    }


    // =================================================================
    // AGGREGATE METRICS UTILITIES
    // =================================================================
    function average(arr) {
        if (!arr || arr.length === 0) return 0;
        var sum = 0;
        for (var i = 0; i < arr.length; i++) sum += arr[i];
        return sum / arr.length;
    }

    function sum(arr) {
        if (!arr || arr.length === 0) return 0;
        var total = 0;
        for (var i = 0; i < arr.length; i++) total += arr[i];
        return total;
    }

    function last(arr) {
        return arr && arr.length > 0 ? arr[arr.length - 1] : 0;
    }

    function secondToLast(arr) {
        return arr && arr.length > 1 ? arr[arr.length - 2] : last(arr);
    }

    function delta(current, previous) {
        return current - previous;
    }

    function deltaPercent(current, previous) {
        if (previous === 0) return 0;
        return ((current - previous) / Math.abs(previous)) * 100;
    }

    // Standard deviation
    function stdDev(arr) {
        if (arr.length < 2) return 0;
        var mean = average(arr);
        var squaredDiffs = 0;
        for (var i = 0; i < arr.length; i++) {
            squaredDiffs += (arr[i] - mean) * (arr[i] - mean);
        }
        return Math.sqrt(squaredDiffs / (arr.length - 1));
    }

    // Min and max
    function minVal(arr) {
        return Math.min.apply(null, arr);
    }

    function maxVal(arr) {
        return Math.max.apply(null, arr);
    }

    // Compute aggregate KPIs from filtered data
    function computeFacilityKPIs(facility, rangeValue) {
        var fpy = sliceDataByRange(facility.firstPassYield, rangeValue);
        var rej = sliceDataByRange(facility.rejectionRate, rangeValue);
        var comp = sliceDataByRange(facility.complaintRate, rangeValue);
        var qs = sliceDataByRange(facility.qualityScore, rangeValue);
        var bv = sliceDataByRange(facility.batchVolume, rangeValue);
        var dpmArr = sliceDataByRange(facility.dpm, rangeValue);
        var mttrArr = sliceDataByRange(facility.mttr, rangeValue);

        var currentFPY = last(fpy);
        var prevFPY = secondToLast(fpy);
        var currentRej = last(rej);
        var prevRej = secondToLast(rej);
        var currentComp = last(comp);
        var prevComp = secondToLast(comp);
        var currentQS = last(qs);
        var prevQS = secondToLast(qs);

        return {
            avgFPY: Math.round(average(fpy) * 100) / 100,
            avgRejection: Math.round(average(rej) * 100) / 100,
            avgComplaints: Math.round(average(comp) * 1000) / 1000,
            avgQualityScore: Math.round(average(qs) * 10) / 10,
            avgDPM: Math.round(average(dpmArr)),
            avgMTTR: Math.round(average(mttrArr) * 10) / 10,
            totalBatches: sum(bv),
            currentFPY: currentFPY,
            currentRejection: currentRej,
            currentComplaints: currentComp,
            currentQualityScore: currentQS,
            deltaFPY: Math.round(delta(currentFPY, prevFPY) * 100) / 100,
            deltaRejection: Math.round(delta(currentRej, prevRej) * 100) / 100,
            deltaComplaints: Math.round(delta(currentComp, prevComp) * 1000) / 1000,
            deltaQualityScore: Math.round(delta(currentQS, prevQS) * 10) / 10
        };
    }

    function computeSupplierKPIs(supplier, rangeValue) {
        var qs = sliceDataByRange(supplier.qualityScore, rangeValue);
        var dr = sliceDataByRange(supplier.defectRate, rangeValue);
        var otd = sliceDataByRange(supplier.otdRate, rangeValue);
        var ncr = sliceDataByRange(supplier.ncrCount, rangeValue);
        var la = sliceDataByRange(supplier.lotAcceptance, rangeValue);
        var vol = sliceDataByRange(supplier.volume, rangeValue);

        var currentQS = last(qs);
        var prevQS = secondToLast(qs);

        return {
            avgQualityScore: Math.round(average(qs) * 10) / 10,
            avgDefectRate: Math.round(average(dr) * 100) / 100,
            avgOTD: Math.round(average(otd) * 10) / 10,
            totalNCR: sum(ncr),
            avgLotAcceptance: Math.round(average(la) * 10) / 10,
            totalVolume: Math.round(sum(vol)),
            currentQS: currentQS,
            currentDefectRate: last(dr),
            currentOTD: last(otd),
            deltaQS: Math.round(delta(currentQS, prevQS) * 10) / 10,
            // 6-month averages for anomaly detection
            recent6mQS: Math.round(average(qs.slice(-6)) * 10) / 10,
            recent6mDefect: Math.round(average(dr.slice(-6)) * 100) / 100,
            recent6mOTD: Math.round(average(otd.slice(-6)) * 10) / 10,
            recent6mNCR: Math.round(average(ncr.slice(-6)) * 100) / 100,
            recent6mLotAcceptance: Math.round(average(la.slice(-6)) * 10) / 10
        };
    }

    // Compute global KPIs (across all facilities)
    function computeGlobalKPIs(facilities, rangeValue) {
        var allFPY = [];
        var allRej = [];
        var allComp = [];
        var allQS = [];
        var totalBatches = 0;
        var allDPM = [];

        for (var i = 0; i < facilities.length; i++) {
            var kpis = computeFacilityKPIs(facilities[i], rangeValue);
            allFPY.push(kpis.avgFPY);
            allRej.push(kpis.avgRejection);
            allComp.push(kpis.avgComplaints);
            allQS.push(kpis.avgQualityScore);
            allDPM.push(kpis.avgDPM);
            totalBatches += kpis.totalBatches;
        }

        // Also compute supplier index
        var supplierData = generateSupplierData();
        var supplierQS = [];
        for (var j = 0; j < supplierData.length; j++) {
            var skpis = computeSupplierKPIs(supplierData[j], rangeValue);
            supplierQS.push(skpis.avgQualityScore);
        }

        var globalFPY = Math.round(average(allFPY) * 100) / 100;
        var globalRej = Math.round(average(allRej) * 100) / 100;
        var globalComp = Math.round(average(allComp) * 1000) / 1000;
        var globalQS = Math.round(average(allQS) * 10) / 10;
        var supplierQI = Math.round(average(supplierQS) * 10) / 10;

        // compute previous period deltas (compare last month to second-to-last)
        // using full range averages - compute from individual facility deltas
        var prevFPYs = [], prevRejs = [], prevComps = [], prevQSs = [];
        for (var k = 0; k < facilities.length; k++) {
            var fpy = sliceDataByRange(facilities[k].firstPassYield, rangeValue);
            var rej = sliceDataByRange(facilities[k].rejectionRate, rangeValue);
            var comp = sliceDataByRange(facilities[k].complaintRate, rangeValue);
            var qs = sliceDataByRange(facilities[k].qualityScore, rangeValue);
            if (fpy.length > 1) {
                prevFPYs.push(average(fpy.slice(0, -1)));
                prevRejs.push(average(rej.slice(0, -1)));
                prevComps.push(average(comp.slice(0, -1)));
                prevQSs.push(average(qs.slice(0, -1)));
            }
        }
        var prevGlobalFPY = prevFPYs.length > 0 ? Math.round(average(prevFPYs) * 100) / 100 : globalFPY;
        var prevGlobalRej = prevRejs.length > 0 ? Math.round(average(prevRejs) * 100) / 100 : globalRej;
        var prevGlobalComp = prevComps.length > 0 ? Math.round(average(prevComps) * 1000) / 1000 : globalComp;
        var prevGlobalQS = prevQSs.length > 0 ? Math.round(average(prevQSs) * 10) / 10 : globalQS;

        return {
            qualityScore: globalQS,
            firstPassYield: globalFPY,
            rejectionRate: globalRej,
            complaintRate: globalComp,
            supplierQualityIndex: supplierQI,
            totalBatches: totalBatches,
            avgDPM: Math.round(average(allDPM)),
            deltaQS: Math.round((globalQS - prevGlobalQS) * 10) / 10,
            deltaFPY: Math.round((globalFPY - prevGlobalFPY) * 100) / 100,
            deltaRejection: Math.round((globalRej - prevGlobalRej) * 100) / 100,
            deltaComplaints: Math.round((globalComp - prevGlobalComp) * 1000) / 1000
        };
    }


    // =================================================================
    // PUBLIC API
    // =================================================================
    return {
        // Generators
        generateFacilityData: generateFacilityData,
        generateSupplierData: generateSupplierData,
        generateMonthLabels: generateMonthLabels,

        // Configuration / maps
        facilitySupplierMap: facilitySupplierMap,
        dateRangeOptions: dateRangeOptions,

        // Filtering
        getDateRangeIndices: getDateRangeIndices,
        sliceDataByRange: sliceDataByRange,

        // Aggregation
        computeFacilityKPIs: computeFacilityKPIs,
        computeSupplierKPIs: computeSupplierKPIs,
        computeGlobalKPIs: computeGlobalKPIs,

        // Utilities
        average: average,
        sum: sum,
        last: last,
        stdDev: stdDev,
        minVal: minVal,
        maxVal: maxVal,
        delta: delta,
        deltaPercent: deltaPercent,
        clamp: clamp
    };

})();
