/*
<!--
From Uiverse.io by SmookyDev - https://uiverse.io/SmookyDev/nasty-zebra-5
MIT License, Copyright (c) SmookyDev (SMOOKY DEV)
-->
*/
"use client";

import { useState } from "react";
import { useSiteSettings } from "@/context/SiteSettingsContext";

export default function ThankYouEnvelope({ orderNumber }) {
  const [opened, setOpened] = useState(false);
  const { settings } = useSiteSettings();

  return (
    <div className="flex flex-col items-center pt-16 pb-4 select-none">
      <div
        role="button"
        tabIndex={0}
        aria-label="Open order confirmation envelope"
        aria-pressed={opened}
        onClick={() => setOpened((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpened((prev) => !prev);
          }
        }}
        className="card cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-orange rounded-sm"
      >
        <div className="relative bg-navy-dark w-[300px] sm:w-[360px] group transition-all duration-700 aspect-video flex items-center justify-center shadow-2xl">
          {/* Inner Letter Card */}
          <div
            className={`transition-all flex flex-col items-center py-4 px-5 justify-start duration-300 group-hover:duration-1000 bg-white border border-navy/10 shadow-md w-full h-full absolute ${
              opened
                ? "-translate-y-16 duration-1000"
                : "group-hover:-translate-y-16"
            }`}
          >
            <p className="text-lg sm:text-xl font-extrabold text-navy text-center leading-tight">
              Thank You for Your Order!
            </p>
            <p className="mt-1.5 text-[11px] sm:text-xs font-mono font-bold text-orange bg-offwhite px-2.5 py-0.5 rounded border border-orange/30">
              {orderNumber}
            </p>
            <p className="mt-2 px-3 text-center text-[10px] sm:text-[11px] text-navy/75 leading-snug">
              Your order request has been received. We will contact you shortly!
            </p>
            <p className="font-bold text-[10px] tracking-wider uppercase text-navy/60 pt-3">
              {settings.shop_name}
            </p>
          </div>

          {/* Wax Seal */}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className={`seal bg-orange text-white w-11 aspect-square rounded-full z-40 text-[11px] flex items-center justify-center font-extrabold tracking-wider [clip-path:polygon(50%_0%,_80%_10%,_100%_35%,_100%_70%,_80%_90%,_50%_100%,_20%_90%,_0%_70%,_0%_35%,_20%_10%)] transition-all duration-1000 border-4 border-orange-hover cursor-pointer ${
              opened
                ? "opacity-0 scale-0 rotate-180"
                : "group-hover:opacity-0 group-hover:scale-0 group-hover:rotate-180"
            }`}
          >
            LH
          </button>

          {/* Top Flap */}
          <div
            className={`tp transition-all duration-1000 group-hover:duration-100 bg-navy absolute w-full h-full ${
              opened
                ? "[clip-path:polygon(50%_0%,_100%_0,_0_0)] duration-100"
                : "[clip-path:polygon(50%_50%,_100%_0,_0_0)] group-hover:[clip-path:polygon(50%_0%,_100%_0,_0_0)]"
            }`}
          />

          {/* Left Flap */}
          <div className="lft transition-all duration-700 absolute w-full h-full bg-[#122340] [clip-path:polygon(50%_50%,_0_0,_0_100%)]" />

          {/* Right Flap */}
          <div className="rgt transition-all duration-700 absolute w-full h-full bg-navy [clip-path:polygon(50%_50%,_100%_0,_100%_100%)]" />

          {/* Bottom Flap */}
          <div className="btm transition-all duration-700 absolute w-full h-full bg-[#122340] [clip-path:polygon(50%_50%,_100%_100%,_0_100%)]" />
        </div>
      </div>

      <p className="mt-4 text-xs font-medium text-navy/60">
        Hover or tap the envelope to {opened ? "close" : "open"} your thank-you
        card
      </p>
    </div>
  );
}
