"use client"

import ROUTES, { routeHelpers } from '../../lib/routes';
import { LazyMotion, domAnimation, m } from 'framer-motion';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import React from 'react'
import { useAuthCheck } from '../lib/authUtils';
import { ArrowUpRight } from 'lucide-react';

interface GenerateYourStrategyBtnProps {
    className?: string;
    animationDelay?: number;
    translationKey?: string;
    translationNamespace?: string;
    fallbackText?: string;
    /** When set (e.g. CMS), overrides translation + fallback for the button label */
    labelOverride?: string;
}

const GenerateYourStrategyBtn: React.FunctionComponent<GenerateYourStrategyBtnProps> = (
    {
        className = "",
        animationDelay = 0.4,
        translationKey = "generateYourStrategy",
        translationNamespace = "Hero",
        fallbackText = "Generate Your Strategy",
        labelOverride,
    }
) => {

    const { isAuthenticated } = useAuthCheck();
    const t = useTranslations(translationNamespace);

    let buttonText = fallbackText;
    if (labelOverride && labelOverride.trim()) {
        buttonText = labelOverride.trim();
    } else {
        try {
            const translated = t(translationKey);
            if (translated && !translated.startsWith(`${translationNamespace}.`)) {
                buttonText = translated;
            }
        } catch {
            buttonText = fallbackText;
        }
    }


    return (
        <LazyMotion features={domAnimation}>
        <m.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: animationDelay, ease: "easeOut" }}
            className={className}
        >
            <Link
                href={isAuthenticated ? ROUTES.APP : "/go/signup-start"}
                className="inline-flex items-center gap-2 px-4 sm:px-6 md:px-8 py-2.5 sm:py-3 md:py-4 bg-[#3541ED] text-[#FFFFFF] text-sm sm:text-base md:text-[18px] font-semibold rounded-[24px] hover:bg-[#3541ED]/90 transition-all duration-200"
            >
                <span>{buttonText}</span>
                <ArrowUpRight className="size-[18px] sm:size-[20px]" />
            </Link>
        </m.div>
        </LazyMotion>
    )
}

export default GenerateYourStrategyBtn
