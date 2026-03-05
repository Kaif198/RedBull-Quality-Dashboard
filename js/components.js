// =====================================================================
// RED BULL QPI PLATFORM — Shared UI Components
// Light Theme Edition — Enhanced animations and interactions
// =====================================================================

// Animated number counter using requestAnimationFrame + easeOutExpo
function useAnimatedNumber(target, duration) {
    var ref = React.useRef(null);
    var animRef = React.useRef(null);
    React.useEffect(function () {
        if (animRef.current) cancelAnimationFrame(animRef.current);
        var start = performance.now();
        var from = 0;
        function easeOutExpo(t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }
        function tick(now) {
            var elapsed = Math.min((now - start) / (duration || 1500), 1);
            var val = from + (target - from) * easeOutExpo(elapsed);
            if (ref.current) {
                ref.current.textContent = typeof target === 'number' && target % 1 !== 0
                    ? val.toFixed(target < 1 ? 3 : target < 10 ? 2 : 1)
                    : Math.round(val);
            }
            if (elapsed < 1) animRef.current = requestAnimationFrame(tick);
        }
        animRef.current = requestAnimationFrame(tick);
        return function () { if (animRef.current) cancelAnimationFrame(animRef.current); };
    }, [target, duration]);
    return ref;
}

// SVG Circular Progress Ring — light theme
function ProgressRing(props) {
    var size = props.size || 120;
    var stroke = props.stroke || 6;
    var value = props.value || 0;
    var max = props.max || 100;
    var color = props.color || '#CC0033';
    var r = (size - stroke * 2) / 2;
    var circ = 2 * Math.PI * r;
    var pct = Math.min(value / max, 1);
    var offset = circ * (1 - pct);
    var numRef = useAnimatedNumber(value, 1500);

    return React.createElement('div', {
        className: 'progress-ring-container',
        style: { width: size, height: size }
    },
        React.createElement('svg', {
            className: 'progress-ring',
            width: size,
            height: size,
            viewBox: '0 0 ' + size + ' ' + size
        },
            React.createElement('circle', {
                className: 'progress-ring-bg',
                cx: size / 2, cy: size / 2, r: r,
                strokeWidth: stroke
            }),
            React.createElement('circle', {
                className: 'progress-ring-fill',
                cx: size / 2, cy: size / 2, r: r,
                stroke: color,
                strokeWidth: stroke,
                strokeDasharray: circ,
                strokeDashoffset: offset,
                style: { transition: 'stroke-dashoffset 1.5s cubic-bezier(0.25,0.8,0.25,1)' }
            })
        ),
        React.createElement('span', {
            className: 'progress-ring-value',
            ref: numRef,
            style: { fontSize: size < 70 ? '0.95rem' : size < 90 ? '1.15rem' : '1.5rem' }
        }, '0')
    );
}

// KPI Card with animated counter — light theme
function KPICard(props) {
    var numRef = useAnimatedNumber(props.value, 1500);
    var deltaClass = props.delta > 0
        ? (props.invertDelta ? 'negative' : 'positive')
        : props.delta < 0
            ? (props.invertDelta ? 'positive' : 'negative')
            : 'neutral';
    var arrow = props.delta > 0 ? '\u2191' : props.delta < 0 ? '\u2193' : '\u2192';

    return React.createElement('div', {
        className: 'card kpi-card card-shimmer animate-in animate-in-delay-' + (props.delay || 0)
    },
        React.createElement('div', { className: 'kpi-label' }, props.label),
        props.showRing
            ? React.createElement(ProgressRing, {
                value: props.value,
                size: 96,
                stroke: 5,
                color: props.ringColor || '#CC0033'
            })
            : React.createElement('div', { className: 'kpi-value' },
                React.createElement('span', { ref: numRef }, '0'),
                props.unit
                    ? React.createElement('span', { className: 'kpi-unit' }, props.unit)
                    : null
            ),
        React.createElement('div', { className: 'kpi-delta ' + deltaClass },
            React.createElement('span', { className: 'arrow' }, arrow),
            ' ',
            (props.delta > 0 ? '+' : '') +
            (typeof props.delta === 'number' ? props.delta.toFixed(2) : props.delta) +
            (props.deltaUnit || '')
        )
    );
}

// Red Bull logo path
var RB_LOGO_SVG = 'assets/redbull-logo.png.png';

// Navigation Bar — light theme with sticky scroll effect
function NavBar(props) {
    var tabs = [
        { id: 'executive', label: 'Executive Summary' },
        { id: 'facility', label: 'Facility Performance' },
        { id: 'supplier', label: 'Supplier Scorecard' },
        { id: 'predictive', label: 'Predictive Analytics' },
        { id: 'spc', label: 'Statistical Process Control' },
        { id: 'governance', label: 'Reporting & Governance' }
    ];

    var scrolled = React.useState(false);
    var isScrolled = scrolled[0]; var setScrolled = scrolled[1];

    React.useEffect(function () {
        function onScroll() { setScrolled(window.scrollY > 10); }
        window.addEventListener('scroll', onScroll, { passive: true });
        return function () { window.removeEventListener('scroll', onScroll); };
    }, []);

    return React.createElement('nav', { className: 'navbar' + (isScrolled ? ' scrolled' : '') },
        React.createElement('div', {
            className: 'navbar-brand',
            style: { cursor: 'pointer' },
            onClick: function () { if (props.onNavigateHome) props.onNavigateHome(); }
        },
            React.createElement('img', {
                src: RB_LOGO_SVG,
                alt: 'Red Bull',
                className: 'navbar-brand-logo'
            }),
            React.createElement('div', { className: 'navbar-brand-divider' }),
            React.createElement('div', null,
                React.createElement('div', { className: 'navbar-brand-text' }, 'Quality Performance Intelligence'),
                React.createElement('div', { className: 'navbar-brand-subtitle' }, 'Global Operations')
            )
        ),
        React.createElement('div', { className: 'navbar-tabs' },
            tabs.map(function (tab) {
                return React.createElement('button', {
                    key: tab.id,
                    className: 'navbar-tab' + (props.activeTab === tab.id ? ' active' : ''),
                    onClick: function () { props.onTabChange(tab.id); }
                }, tab.label);
            }),
            React.createElement('div', { className: 'select-wrapper', style: { marginLeft: '12px' } },
                React.createElement('select', {
                    className: 'select-input',
                    value: props.dateRange,
                    onChange: function (e) { props.onDateRangeChange(e.target.value); },
                    style: { minWidth: '140px' }
                }, RedBullData.dateRangeOptions.map(function (opt) {
                    return React.createElement('option', { key: opt.value, value: opt.value }, opt.label);
                }))
            )
        )
    );
}

// Narrative Block — light theme with red left border
function NarrativeBlock(props) {
    return React.createElement('div', {
        className: 'narrative-block ' + (props.className || '')
    },
        React.createElement('div', { className: 'narrative-label' }, props.label || 'ANALYSIS'),
        React.createElement('div', {
            className: 'narrative-text',
            dangerouslySetInnerHTML: { __html: props.text || '' }
        })
    );
}

// Alert Card — light theme
function AlertCard(props) {
    var a = props.alert;
    return React.createElement('div', { className: 'alert-card ' + (a.severity || 'warning') },
        React.createElement('div', { className: 'alert-severity' },
            a.severity === 'critical' ? 'CRITICAL' : a.severity === 'info' ? 'INFO' : 'WARNING'
        ),
        React.createElement('div', { className: 'alert-body' },
            React.createElement('div', { className: 'alert-title' }, a.title),
            React.createElement('div', { className: 'alert-description' }, a.description),
            React.createElement('div', {
                className: 'alert-description',
                style: { marginTop: 4, color: '#9CA3AF', fontSize: '0.78rem' }
            }, 'Source: ' + a.modelSource + ' | Confidence: ' + a.confidence),
            props.onNavigate
                ? React.createElement('span', {
                    className: 'alert-link',
                    onClick: function () { props.onNavigate(a.section); }
                }, 'View Details \u2192')
                : null
        )
    );
}

// Risk Badge — light theme
function RiskBadge(props) {
    var cls = props.level === 'High'
        ? 'badge-high'
        : props.level === 'Moderate'
            ? 'badge-moderate'
            : 'badge-low';
    return React.createElement('span', { className: 'badge ' + cls },
        props.score != null ? props.score + ' \u2014 ' + props.level : props.level
    );
}

// Facility Card — light theme with improved sparkline
function FacilityCard(props) {
    var f = props.facility;
    var kpis = props.kpis;
    var risk = props.risk;
    var sparkRef = React.useRef(null);

    React.useEffect(function () {
        if (!sparkRef.current) return;
        var last12 = f.rejectionRate.slice(-12);
        Plotly.newPlot(sparkRef.current, [{
            y: last12,
            type: 'scatter',
            mode: 'lines',
            fill: 'tozeroy',
            line: { color: '#CC0033', width: 2 },
            fillcolor: 'rgba(204,0,51,0.07)',
            hoverinfo: 'y'
        }], {
            margin: { l: 0, r: 0, t: 0, b: 0 },
            height: 50,
            paper_bgcolor: 'transparent',
            plot_bgcolor: 'transparent',
            xaxis: { visible: false },
            yaxis: { visible: false }
        }, { displayModeBar: false, responsive: true });
    }, [f]);

    return React.createElement('div', {
        className: 'card facility-card card-shimmer animate-in animate-in-delay-' + (props.delay || 0)
    },
        React.createElement('div', { className: 'facility-card-header' },
            React.createElement('div', { style: { display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1 } },
                React.createElement('span', { className: 'facility-flag' }, f.flag),
                React.createElement('div', null,
                    React.createElement('div', { className: 'facility-name' }, f.name),
                    React.createElement('div', { className: 'facility-location' }, f.location)
                )
            ),
            risk ? React.createElement(RiskBadge, { score: risk.riskScore, level: risk.riskLevel }) : null
        ),
        React.createElement('div', { className: 'facility-metrics' },
            React.createElement('div', { className: 'facility-metric' },
                React.createElement('span', { className: 'facility-metric-label' }, 'Quality Score'),
                React.createElement('span', { className: 'facility-metric-value' }, kpis.currentQualityScore)
            ),
            React.createElement('div', { className: 'facility-metric' },
                React.createElement('span', { className: 'facility-metric-label' }, 'FPY'),
                React.createElement('span', { className: 'facility-metric-value' }, kpis.currentFPY + '%')
            ),
            React.createElement('div', { className: 'facility-metric' },
                React.createElement('span', { className: 'facility-metric-label' }, 'Rejection'),
                React.createElement('span', {
                    className: 'facility-metric-value',
                    style: { color: kpis.currentRejection > 2.5 ? '#DC2626' : kpis.currentRejection > 1.5 ? '#D97706' : '#059669' }
                }, kpis.currentRejection + '%')
            ),
            React.createElement('div', { className: 'facility-metric' },
                React.createElement('span', { className: 'facility-metric-label' }, 'DPM'),
                React.createElement('span', { className: 'facility-metric-value' }, kpis.avgDPM)
            )
        ),
        React.createElement('div', { className: 'facility-sparkline', ref: sparkRef })
    );
}

// Supplier Card — light theme
function SupplierCard(props) {
    var s = props.supplier;
    var kpis = props.kpis;
    var risk = props.risk;
    var trendDir = kpis.deltaQS > 0.5 ? 'up' : kpis.deltaQS < -0.5 ? 'down' : 'flat';
    var trendSymbol = trendDir === 'up' ? '\u2191' : trendDir === 'down' ? '\u2193' : '\u2192';
    var scoreColor = kpis.currentQS >= 85 ? '#059669' : kpis.currentQS >= 75 ? '#D97706' : '#DC2626';

    return React.createElement('div', {
        className: 'card supplier-card card-shimmer animate-in animate-in-delay-' + (props.delay || 0)
    },
        React.createElement('div', { className: 'supplier-card-header' },
            React.createElement('div', null,
                React.createElement('div', { className: 'supplier-name' }, s.name),
                React.createElement('div', { className: 'supplier-type' }, s.type)
            ),
            React.createElement(ProgressRing, {
                value: kpis.currentQS,
                size: 56,
                stroke: 4,
                color: scoreColor
            })
        ),
        React.createElement('div', { className: 'supplier-metrics' },
            React.createElement('div', null,
                React.createElement('div', { className: 'supplier-metric-label' }, 'Defect Rate'),
                React.createElement('div', { className: 'supplier-metric-value' }, kpis.currentDefectRate + '%')
            ),
            React.createElement('div', null,
                React.createElement('div', { className: 'supplier-metric-label' }, 'OTD'),
                React.createElement('div', { className: 'supplier-metric-value' }, kpis.currentOTD + '%')
            ),
            React.createElement('div', null,
                React.createElement('div', { className: 'supplier-metric-label' }, 'NCRs (Qtr)'),
                React.createElement('div', { className: 'supplier-metric-value' },
                    RedBullData.sum(s.ncrCount.slice(-3))
                )
            ),
            React.createElement('div', null,
                React.createElement('div', { className: 'supplier-metric-label' }, 'Trend'),
                React.createElement('div', {
                    className: 'supplier-metric-value trend-arrow ' + trendDir
                }, trendSymbol + ' ' + (kpis.deltaQS > 0 ? '+' : '') + kpis.deltaQS)
            )
        ),
        risk
            ? React.createElement('div', { style: { marginTop: 8 } },
                React.createElement(RiskBadge, { score: risk.riskScore, level: risk.riskLevel })
            )
            : null
    );
}

// Plotly chart wrapper — light theme axis/grid colors
function PlotlyChart(props) {
    var ref = React.useRef(null);
    var rendered = React.useRef(false);

    React.useEffect(function () {
        if (!ref.current || !props.data) return;

        var baseLayout = {
            paper_bgcolor: 'transparent',
            plot_bgcolor: 'transparent',
            font: {
                family: 'DM Sans, sans-serif',
                color: '#1F2937',
                size: 12
            },
            margin: { l: 52, r: 28, t: 36, b: 48 },
            xaxis: {
                gridcolor: 'rgba(0,0,0,0.06)',
                zerolinecolor: 'rgba(0,0,0,0.10)',
                linecolor: 'rgba(0,0,0,0.15)',
                tickfont: { color: '#4B5563', size: 11, family: 'DM Sans, sans-serif' },
                tickcolor: 'rgba(0,0,0,0.15)',
                title: { font: { color: '#1F2937', size: 12 } }
            },
            yaxis: {
                gridcolor: 'rgba(0,0,0,0.06)',
                zerolinecolor: 'rgba(0,0,0,0.10)',
                linecolor: 'rgba(0,0,0,0.15)',
                tickfont: { color: '#4B5563', size: 11, family: 'DM Sans, sans-serif' },
                tickcolor: 'rgba(0,0,0,0.15)',
                title: { font: { color: '#1F2937', size: 12 } }
            },
            legend: {
                font: { color: '#1F2937', size: 12, family: 'DM Sans, sans-serif' },
                bgcolor: 'rgba(255,255,255,0.92)',
                bordercolor: '#E5E7EB',
                borderwidth: 1
            },
            hoverlabel: {
                bgcolor: '#0D1B2A',
                bordercolor: '#CC0033',
                font: { color: '#fff', family: 'DM Sans, sans-serif', size: 12 }
            }
        };

        var layout = Object.assign({}, baseLayout, props.layout || {});

        // Deep merge xaxis/yaxis if provided
        if (props.layout && props.layout.xaxis) {
            layout.xaxis = Object.assign({}, baseLayout.xaxis, props.layout.xaxis);
        }
        if (props.layout && props.layout.yaxis) {
            layout.yaxis = Object.assign({}, baseLayout.yaxis, props.layout.yaxis);
        }

        if (!rendered.current) {
            Plotly.newPlot(ref.current, props.data, layout, { displayModeBar: false, responsive: true });
            rendered.current = true;
        } else {
            Plotly.react(ref.current, props.data, layout, { displayModeBar: false, responsive: true });
        }
    }, [props.data, props.layout]);

    React.useEffect(function () {
        return function () { if (ref.current) Plotly.purge(ref.current); };
    }, []);

    return React.createElement('div', {
        className: 'plotly-container',
        ref: ref,
        style: props.style || {}
    });
}

// Section wrapper with scroll-reveal animation
function Section(props) {
    var ref = React.useRef(null);
    var visible = React.useRef(false);

    React.useEffect(function () {
        if (!ref.current || visible.current) return;
        var obs = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) {
                    e.target.classList.add('visible');
                    visible.current = true;
                }
            });
        }, { threshold: 0.04 });
        obs.observe(ref.current);
        return function () { obs.disconnect(); };
    }, []);

    return React.createElement('div', {
        ref: ref,
        className: 'scroll-reveal ' + (props.className || ''),
        style: props.style
    }, props.children);
}

// Modal — light theme
function Modal(props) {
    // Close on Escape key
    React.useEffect(function () {
        if (!props.open) return;
        function onKey(e) { if (e.key === 'Escape') props.onClose(); }
        document.addEventListener('keydown', onKey);
        return function () { document.removeEventListener('keydown', onKey); };
    }, [props.open, props.onClose]);

    if (!props.open) return null;

    return React.createElement('div', {
        className: 'modal-overlay',
        onClick: function (e) { if (e.target === e.currentTarget) props.onClose(); }
    },
        React.createElement('div', { className: 'modal-container' },
            React.createElement('div', { className: 'modal-header' },
                React.createElement('h3', { className: 'modal-title' }, props.title),
                React.createElement('button', {
                    className: 'modal-close',
                    onClick: props.onClose
                }, '\u00D7')
            ),
            React.createElement('div', { className: 'modal-body' }, props.children),
            props.footer
                ? React.createElement('div', { className: 'modal-footer' }, props.footer)
                : null
        )
    );
}

// Footer — dark contrast strip with light logo
function AppFooter() {
    return React.createElement('footer', { className: 'app-footer' },
        React.createElement('div', { className: 'footer-brand' },
            React.createElement('img', {
                src: RB_LOGO_SVG,
                alt: 'Red Bull',
                className: 'footer-logo'
            }),
            React.createElement('div', { className: 'footer-separator' }),
            React.createElement('span', { className: 'footer-text' }, 'Powered by Quality Intelligence')
        ),
        React.createElement('div', { className: 'flex-col', style: { alignItems: 'flex-end', gap: '4px' } },
            React.createElement('span', { className: 'footer-meta' },
                '\u00A9 2026 Red Bull GmbH \u2014 Quality Operations Division \u2014 Elsbethen, Austria'
            ),
            React.createElement('span', { className: 'footer-meta', style: { color: 'rgba(255,255,255,0.35)' } },
                'Created by Mohammed Kaif Ahmed'
            )
        )
    );
}

// Tab transition component — smooth fade + slide
function TabTransition(props) {
    var ref = React.useRef(null);
    var prevKey = React.useRef(props.tabKey);

    React.useEffect(function () {
        if (!ref.current) return;
        if (prevKey.current !== props.tabKey) {
            ref.current.className = 'tab-content tab-transition-enter';
            requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                    if (ref.current) ref.current.className = 'tab-content tab-transition-active';
                });
            });
            prevKey.current = props.tabKey;
        } else {
            ref.current.className = 'tab-content tab-transition-active';
        }
    }, [props.tabKey]);

    return React.createElement('div', {
        ref: ref,
        className: 'tab-content tab-transition-active'
    }, props.children);
}

// Stat Strip Component — horizontal metrics row
function StatStrip(props) {
    var items = props.items || [];
    return React.createElement('div', { className: 'stat-strip mb-xl' },
        items.map(function (item, i) {
            return React.createElement('div', { key: i, className: 'stat-strip-item' },
                React.createElement('div', {
                    className: 'stat-strip-value ' + (item.color || '')
                }, item.value),
                React.createElement('div', { className: 'stat-strip-label' }, item.label)
            );
        })
    );
}

// Section Banner Component (dark banner with red glow)
function SectionBanner(props) {
    return React.createElement('div', { className: 'section-banner animate-in' },
        React.createElement('div', null,
            props.chip
                ? React.createElement('div', { className: 'section-chip' }, props.chip)
                : null,
            React.createElement('div', { className: 'section-banner-title' }, props.title),
            props.subtitle
                ? React.createElement('div', { className: 'section-banner-subtitle' }, props.subtitle)
                : null
        ),
        props.badge
            ? React.createElement('div', { className: 'section-banner-badge' }, props.badge)
            : null
    );
}

// Metric Chip Row — for model stats
function MetricChipRow(props) {
    var chips = props.chips || [];
    return React.createElement('div', { className: 'metric-chip-row' },
        chips.map(function (chip, i) {
            return React.createElement('div', { key: i, className: 'metric-chip' },
                React.createElement('div', {
                    className: 'metric-chip-value',
                    style: chip.color ? { color: chip.color } : {}
                }, chip.value),
                React.createElement('div', { className: 'metric-chip-label' }, chip.label)
            );
        })
    );
}

// Risk Meter — visual horizontal bar for risk score
function RiskMeter(props) {
    var score = props.score || 0;
    var level = score >= 61 ? 'high' : score >= 31 ? 'moderate' : 'low';
    var numRef = useAnimatedNumber(score, 1200);

    return React.createElement('div', { style: { width: '100%' } },
        React.createElement('div', { className: 'risk-score-display' },
            React.createElement('span', {
                className: 'risk-score-number ' + level,
                ref: numRef
            }, '0'),
            React.createElement(RiskBadge, { level: level.charAt(0).toUpperCase() + level.slice(1) })
        ),
        React.createElement('div', { className: 'risk-meter' },
            React.createElement('div', {
                className: 'risk-meter-fill ' + level,
                style: { width: Math.min(score, 100) + '%' }
            })
        )
    );
}
