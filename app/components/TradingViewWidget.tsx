// 'use client';

// // TradingViewWidget.jsx
// import React, { useEffect, useRef, memo } from 'react';
// import { useTradingView } from '../context/TradingViewContext';

// declare global {
//   interface Window {
//     TradingView: any;
//   }
// }

// function TradingViewWidget() {
//   const container = useRef<HTMLDivElement>(null);
//   const { setChartReady, setWidget } = useTradingView();

//   useEffect(() => {
//     const script = document.createElement("script");
//     script.src = "/charting_library/charting_library.js";
//     script.async = true;
//     script.onload = () => {
//       if (container.current && window.TradingView) {
//         const widget = new window.TradingView.widget({
//           container: container.current,
//           autosize: true,
//           symbol: "NASDAQ:AAPL",
//           interval: "D",
//           timezone: "Etc/UTC",
//           theme: "dark",
//           style: "1",
//           locale: "en",
//           enable_publishing: false,
//           allow_symbol_change: true,
//           save_image: false,
//           studies: [],
//           show_popup_button: true,
//           popup_width: "1000",
//           popup_height: "650",
//           height: "500",
//           width: "100%",
//           toolbar_bg: "#161515",
//           loading_screen: { backgroundColor: "#161515" },
//           library_path: "/charting_library/",
//           custom_css_url: "/trading.css",
//           overrides: {
//             "paneProperties.background": "#161515",
//             "paneProperties.vertGridProperties.color": "#363636",
//             "paneProperties.horzGridProperties.color": "#363636",
//           },
//           disabled_features: ["use_localstorage_for_settings"],
//           enabled_features: ["study_templates"],
//           charts_storage_url: 'https://saveload.tradingview.com',
//           client_id: 'tradingview.com',
//           user_id: 'public_user',
//           fullscreen: false,
//           studies_overrides: {},
//         });

//         widget.onChartReady(() => {
//           console.log("Chart is ready");
//           setWidget(widget);
//           setChartReady(true);
//         });
//       }
//     };

//     document.body.appendChild(script);

//     return () => {
//       setChartReady(false);
//       setWidget(null);
//       if (document.body.contains(script)) {
//         document.body.removeChild(script);
//       }
//     };
//   }, [setChartReady, setWidget]);

//   return (
//     <div className="tradingview-widget-container" ref={container} style={{ height: "500px", width: "100%" }}>
//       <div className="tradingview-widget-container__widget" style={{ height: "calc(100% - 32px)", width: "100%" }}></div>
//     </div>
//   );
// }

// export default memo(TradingViewWidget);


// TradingViewWidget.jsx
import React, { useEffect, useRef, memo } from 'react';

function TradingViewWidget() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(
    () => {
      const script = document.createElement("script");
      script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
      script.type = "text/javascript";
      script.async = true;
      script.innerHTML = `
        {
          "autosize": true,
          "symbol": "NASDAQ:AAPL",
          "interval": "D",
          "timezone": "Etc/UTC",
          "theme": "dark",
          "style": "1",
          "locale": "en",
          "withdateranges": true,
          "hide_side_toolbar": false,
          "allow_symbol_change": true,
          "details": true,
          "hotlist": true,
          "support_host": "https://www.tradingview.com",
          "height": "100%"
        }`;
      if (container.current) {
        container.current.appendChild(script);
      }
    },
    []
  );

  return (
    <div className="tradingview-widget-container" ref={container} style={{ height: "100%", width: "100%" }}>
      <div className="tradingview-widget-container__widget" style={{ height: "calc(100% - 20px)", width: "100%" }}></div>
      <div className="tradingview-widget-copyright" style={{ fontSize: '10px', height: '20px', overflow: 'hidden' }}>
        <a href="https://www.tradingview.com/" rel="noopener nofollow" target="_blank">
          <span className="blue-text" style={{ fontSize: '10px' }}>Track all markets on TradingView</span>
        </a>
      </div>
    </div>
  );
}

export default memo(TradingViewWidget);
