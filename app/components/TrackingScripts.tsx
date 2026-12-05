import { GoogleTagManager } from "@next/third-parties/google";
import Script from "next/script";
import { MICROSOFT_CLARITY_PROJECT_ID } from "@/lib/microsoftClarity";

export default function TrackingScripts() {
  const cookieDomain = process.env.NODE_ENV === "production" ? "pinegen.ai" : "auto";

  return (
    <>
      {/* Google Tag Manager (which contains GA4 G-TRKBLES7Q3) */}
      <GoogleTagManager
        gtmId="GTM-NGZZMZ4P"
        dataLayer={{
          cookie_domain: cookieDomain,
        }}
      />

      {/* Google Ads (gtag.js) */}
      <Script
        id="google-ads-tag"
        src="https://www.googletagmanager.com/gtag/js?id=AW-18003446040"
        strategy="afterInteractive"
      />
      <Script id="google-ads-config" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'AW-18003446040');
        `}
      </Script>

      {/* 3. Meta Pixel (Facebook) */}
      <Script id="meta-pixel" strategy="lazyOnload">
        {`
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '742361185236723');
          fbq('track', 'PageView');
        `}
      </Script>

      {/* 4. Microsoft Clarity */}
      <Script id="microsoft-clarity" strategy="lazyOnload">
        {`
          (function(c,l,a,r,i,t,y){
            c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
            t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
            y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
          })(window, document, "clarity", "script", "${MICROSOFT_CLARITY_PROJECT_ID}");
        `}
      </Script>

      {/* Meta Pixel Noscript Backup */}
      <noscript>
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          src="https://www.facebook.com/tr?id=742361185236723&ev=PageView&noscript=1"
          alt=""
        />
      </noscript>
    </>
  );
}