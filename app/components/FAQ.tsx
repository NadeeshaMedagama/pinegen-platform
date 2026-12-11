'use client';

import React, { useState, useMemo } from 'react';
import { LazyMotion, domAnimation, m } from 'framer-motion';
import { useTranslations } from 'next-intl';
import FaqAccordionItem from '@/app/components/faq/FaqAccordionItem';

interface FAQItem {
  question: string;
  answer: string;
}

const FAQ: React.FC = () => {
  const t = useTranslations('FAQ');
  const [openItem, setOpenItem] = useState<number | null>(null);

  const faqData: FAQItem[] = useMemo(() => [
    {
      question: t('items.noCoding.question'),
      answer: t('items.noCoding.answer')
    },
    {
      question: t('items.strategies.question'),
      answer: t('items.strategies.answer')
    },
    {
      question: t('items.compatibility.question'),
      answer: t('items.compatibility.answer')
    },
    {
      question: t('items.backtest.question'),
      answer: t('items.backtest.answer')
    },
    {
      question: t('items.free.question'),
      answer: t('items.free.answer')
    },
    {
      question: t('items.security.question'),
      answer: t('items.security.answer')
    },
    {
      question: t('items.export.question'),
      answer: t('items.export.answer')
    }
  ], [t]);

  const toggleItem = (index: number) => {
    setOpenItem((current) => (current === index ? null : index));
  };

  return (
    <LazyMotion features={domAnimation}>
    <section className="py-20 bg-[#101014] relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-gradient-to-b from-black via-[#101014] to-black"></div>
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          {/* Left Column - Title */}
          <m.div 
            className="lg:col-span-4"
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-purple-400 via-pink-500 to-cyan-400 bg-clip-text text-transparent mb-6">
              {t('title')}
            </h2>
            <p className="text-gray-400 text-lg leading-relaxed">
              {t('description')}
            </p>
          </m.div>

          {/* Right Column - FAQ Items */}
          <m.div 
            className="lg:col-span-8"
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            viewport={{ once: true }}
          >
            <div className="space-y-4">
              {faqData.map((item, index) => (
                <m.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  viewport={{ once: true }}
                >
                  <FaqAccordionItem
                    id={`home-faq-${index}`}
                    isOpen={openItem === index}
                    onToggle={() => toggleItem(index)}
                    question={item.question}
                  >
                    <p className="text-white font-semibold md:text-base lg:text-lg text-sm text-left leading-relaxed">
                      {item.answer}
                    </p>
                  </FaqAccordionItem>
                </m.div>
              ))}
            </div>
          </m.div>
        </div>
      </div>
    </section>
    </LazyMotion>
  );
};

export default FAQ; 