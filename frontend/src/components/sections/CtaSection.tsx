import React, { useMemo } from 'react'
import { useSpring, animated } from '@react-spring/web'
import { ArrowRight, Phone, Mail, MapPin, Clock, CheckCircle } from 'lucide-react'
import { useLanguage } from '../../contexts/LanguageContext'

export const CtaSection: React.FC = () => {
  const { t } = useLanguage()

  const contactInfo = useMemo(() => [
    { icon: Phone, text: '+7 (777) 123-45-67', href: 'tel:+77771234567' },
    { icon: Mail, text: 'support@mydriving.kz', href: 'mailto:support@mydriving.kz' },
    { icon: MapPin, text: 'Алматы, ул. Абая 150', href: '#' }
  ], [])

  const steps = useMemo(() => [
    { 
      number: '01', 
      title: t('cta.steps.step1.title'), 
      description: t('cta.steps.step1.description') 
    },
    { 
      number: '02', 
      title: t('cta.steps.step2.title'), 
      description: t('cta.steps.step2.description') 
    },
    { 
      number: '03', 
      title: t('cta.steps.step3.title'), 
      description: t('cta.steps.step3.description') 
    }
  ], [t])

  const fadeUp = useSpring({
    from: { opacity: 0, y: 20 },
    to: { opacity: 1, y: 0 },
    config: { mass: 1, tension: 170, friction: 24 }
  })

  return (
    <section id="booking" className="py-20 bg-gradient-to-br from-primary-50 to-primary-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main CTA */}
        <animated.div
          style={fadeUp}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-primary-900 mb-6">
            {t('cta.title')}
          </h2>
          <p className="text-xl text-primary-600 mb-8 max-w-3xl mx-auto">
            {t('cta.subtitle')}
          </p>
          
          <button
            className="bg-gradient-primary text-white px-8 py-4 rounded-lg font-semibold text-lg shadow-soft-lg hover:shadow-soft hover:scale-105 active:scale-95 transition-transform flex items-center space-x-2 mx-auto group"
          >
            <span>{t('cta.button')}</span>
            <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </animated.div>

        {/* How it Works */}
        <animated.div
          style={fadeUp}
          className="mb-20"
        >
          <h3 className="text-3xl font-bold text-primary-900 text-center mb-12">
            {t('cta.steps.title')}
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((step, index) => (
              <animated.div
                key={`step-${index}`}
                style={useSpring({
                  from: { opacity: 0, y: 15 },
                  to: { opacity: 1, y: 0 },
                  delay: index * 100,
                  config: { mass: 1, tension: 170, friction: 20 }
                })}
                className="text-center"
              >
                <div className="relative mb-6">
                  <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-white">{step.number}</span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className="hidden md:block absolute top-8 left-1/2 w-full h-0.5 bg-primary-300 transform translate-x-8"></div>
                  )}
                </div>
                <h4 className="text-xl font-semibold text-primary-900 mb-3">
                  {step.title}
                </h4>
                <p className="text-primary-600">
                  {step.description}
                </p>
              </animated.div>
            ))}
          </div>
        </animated.div>

        {/* Contact Section */}
        <animated.div
          style={fadeUp}
          className="bg-white rounded-2xl shadow-card-lg p-8 md:p-12"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Info */}
            <div>
              <h3 className="text-3xl font-bold text-primary-900 mb-6">
                {t('contact.title')}
              </h3>
              <p className="text-primary-600 mb-8">
                {t('contact.description')}
              </p>
              
              <div className="space-y-4">
                {contactInfo.map((contact, index) => (
                  <a
                    key={index}
                    href={contact.href}
                    className="flex items-center space-x-4 p-4 bg-primary-50 rounded-lg hover:bg-primary-100 hover:translate-x-1 transition-all group"
                  >
                    <div className="bg-gradient-primary p-2 rounded-lg group-hover:scale-110 transition-transform">
                      <contact.icon className="h-5 w-5 text-white" />
                    </div>
                    <span className="text-primary-700 font-medium">{contact.text}</span>
                  </a>
                ))}
              </div>
            </div>

            {/* Quick Features */}
            <div>
              <h4 className="text-2xl font-bold text-primary-900 mb-6">
                {t('advantages.title')}
              </h4>
              
              <div className="space-y-4">
                {[
                  t('advantages.items.0'),
                  t('advantages.items.1'),
                  t('advantages.items.2'),
                  t('advantages.items.3'),
                  t('advantages.items.4'),
                  t('advantages.items.5')
                ].map((feature, index) => (
                  <animated.div
                    key={index}
                    style={useSpring({
                      from: { opacity: 0, x: -10 },
                      to: { opacity: 1, x: 0 },
                      delay: index * 50,
                      config: { mass: 1, tension: 180, friction: 18 }
                    })}
                    className="flex items-center space-x-3"
                  >
                    <div className="bg-gradient-primary p-1 rounded-full">
                      <CheckCircle className="h-4 w-4 text-white" />
                    </div>
                    <span className="text-primary-700">{feature}</span>
                  </animated.div>
                ))}
              </div>

              {/* Working Hours */}
              <div className="mt-8 p-4 bg-accent-blue/5 rounded-lg">
                <div className="flex items-center space-x-3 mb-2">
                  <Clock className="h-5 w-5 text-accent-blue" />
                  <span className="font-semibold text-primary-900">{t('advantages.availability.title')}</span>
                </div>
                <p className="text-primary-600">
                  {t('advantages.availability.hours')}<br />
                  {t('advantages.availability.booking')}
                </p>
              </div>
            </div>
          </div>
        </animated.div>
      </div>
    </section>
  )
}