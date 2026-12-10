export const GA_TRACKING_ID = 'G-TRKBLES7Q3';

// Log page views
export const pageview = (url) => {
  window.gtag('config', GA_TRACKING_ID, {
    page_path: url,
  });
};
