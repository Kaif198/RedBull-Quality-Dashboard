# Red Bull Quality Performance Intelligence (QPI) Dashboard

## Overview
The **Red Bull Quality Performance Intelligence (QPI)** dashboard is a comprehensive, frontend-only analytical platform designed for Red Bull's Global Operations. It provides executives and quality assurance teams with a high-level view of facility performance, supplier risk, predictive analytics, and statistical process control across multiple global facilities.

The application features a modern, premium "Light Mode" aesthetic with a dynamic video-background landing page, glassmorphic UI elements, smooth transitions, and interactive data visualizations.

## Key Features
*   **Dynamic Landing Gateway**: A premium entry page featuring a custom Red Bull video background, live system status indicators, and glassmorphism styling.
*   **Executive Summary**: High-level KPIs (Overall Quality, Avg Rejection, Active Alerts, Supplier Index) with animated counters.
*   **Facility Performance**: Actionable insights per facility (e.g., Salzburg, Glendale, Burapha) including Yield, DPM tracking, and anomaly detection.
*   **Supplier Risk Scorecards**: Detailed assessments of global suppliers (e.g., CanCorp, Sugar Co, Logistics Plus) based on incoming material quality.
*   **Predictive Analytics**: Holt-Winters forecasting models visualized to predict future rejection rates and time-to-breach for critical metrics.
*   **Statistical Process Control (SPC)**: Interactive control charts tracking fill volume deviations over time with dynamically calculated upper and lower control limits.
*   **Reporting & Governance**: Automated insight generation and compliance tracking.

## Technology Stack
This application is built entirely as a client-side Single Page Application (SPA) without requiring complex build steps (like Webpack or Vite). 

*   **Core**: HTML5, Vanilla CSS3, Vanilla JavaScript (ES5/ES6).
*   **Framework**: [React 18](https://reactjs.org/) & ReactDOM (loaded via CDN).
*   **JSX Transpilation**: [Babel Standalone](https://babeljs.io/docs/babel-standalone) (in-browser transpilation).
*   **Data Visualization**: [Plotly.js](https://plotly.com/javascript/) for high-performance, interactive charts.
*   **Icons & Fonts**: Google Fonts (Barlow Condensed, DM Sans).

## Project Structure
```text
RedBull QA/
│
├── index.html           # Main entry point. Loads scripts, CDNs, and mounts React.
│
├── assets/              # Media files (videos, logos, SVGs)
│   ├── landing-video.mp4 
│   └── redbull-logo.png
│
├── css/                 
│   └── styles.css       # Complete application styling (animations, light mode themes, responsive grid)
│
└── js/                  # Application Logic
    ├── data.js          # Synthetic data generation engine (Facilities, Suppliers, SPC data)
    ├── models.js        # Analytics models (Holt-Winters forecast, Risk Scoring, SPC limits)
    ├── narrative.js     # Natural Language Generation (NLG) engine for automated insights
    ├── components.js    # Reusable React UI components (NavBar, Cards, Progress Rings, Plotly Wrapper)
    └── app.js           # Main React Application, State routing, and Landing Page component
```

## How to Run Locally

Because this project relies on ES modules and external font/script fetching, it must be run via a local web server to avoid CORS (Cross-Origin Resource Sharing) issues with `file://` protocols.

### Prerequisites
You need a basic HTTP server. If you have [Node.js](https://nodejs.org/) installed, `serve` is the easiest method.

### Instructions

1.  **Open your terminal** and navigate to the project directory:
    ```bash
    cd "path/to/RedBull QA"
    ```

2.  **Start a local server**. If using Node.js, run:
    ```bash
    npx serve .
    ```
    *Alternatively, you can use Python:*
    ```bash
    python -m http.server 3000
    ```

3.  **View the Application**: Open your browser and navigate to the local address provided by your server (typically `http://localhost:3000`).

## UI Navigation
*   **Enter Dashboard**: Click the red button on the top right of the landing page to enter the main dashboard.
*   **Return Home**: Click the Red Bull logo in the top-left corner of the navigation bar at any time to return to the video landing page.
*   **Change Date Range**: Use the dropdown in the top right of the navigation bar to filter data globally (Last 7 Days, Last 30 Days, YTD).

---
**Created by Mohammed Kaif Ahmed**
