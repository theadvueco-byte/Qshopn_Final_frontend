
import ContactSection from '@/components/ContactSection'
import Footer from '@/components/Footer'
import Header from '@/components/Header'
import HeroSection from '@/components/HeroSection'
import HowItWorks from '@/components/HowItWorks'
import PricingSection from '@/components/PricingSection'
import WhyLinkKart from '@/components/WhyQshopn'
import React from 'react'

const Launch = () => {
  return (
    <div>
      <Header />
      <HeroSection />
      <HowItWorks />
      <WhyLinkKart />
      <PricingSection />
      <ContactSection />
      <Footer />
    </div>
  )
}

export default Launch