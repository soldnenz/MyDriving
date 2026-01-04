import React from 'react'
import { useSpring, animated } from '@react-spring/web'
import { Calendar, Phone, Mail, MapPin, Facebook, Instagram, Twitter } from 'lucide-react'
import { useLanguage } from '../../contexts/LanguageContext'

export const Footer: React.FC = () => {
  const { t } = useLanguage()

  const socialLinks = [
    { icon: Facebook, href: '#', label: 'Facebook' },
    { icon: Instagram, href: '#', label: 'Instagram' },
    { icon: Twitter, href: '#', label: 'Twitter' }
  ]

  const footerLinks = [
    { key: 'privacy', href: '#' },
    { key: 'terms', href: '#' }
  ]

  const fadeIn = useSpring({
    from: { opacity: 0, y: 20 },
    to: { opacity: 1, y: 0 },
    config: { duration: 500 }
  })

  const fadeInDelayed = (delay: number) => useSpring({
    from: { opacity: 0, y: 20 },
    to: { opacity: 1, y: 0 },
    delay,
    config: { duration: 500 }
  })

  return (
    <footer className="bg-primary-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <animated.div
            style={fadeIn}
            className="lg:col-span-2"
          >
            <div className="flex items-center space-x-2 mb-4">
              <div className="bg-gradient-primary p-2 rounded-lg">
                <Calendar className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold">{t('footer.company')}</h3>
                <p className="text-primary-200">{t('app.subtitle')}</p>
              </div>
            </div>
            <p className="text-primary-200 mb-6 max-w-md">
              {t('footer.description')}
            </p>
            
            {/* Social Links */}
            <div className="flex space-x-4">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  className="bg-primary-800 hover:bg-primary-700 p-2 rounded-lg transition-colors hover:scale-110 hover:-translate-y-1 transform transition-transform"
                >
                  <social.icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </animated.div>

          {/* Contact Info */}
          <animated.div
            style={fadeInDelayed(100)}
          >
            <h4 className="text-lg font-semibold mb-4">{t('footer.contact.phone')}</h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <Phone className="h-5 w-5 text-primary-200" />
                <span className="text-primary-200">{t('contact.phone')}</span>
              </div>
              <div className="flex items-center space-x-3">
                <Mail className="h-5 w-5 text-primary-200" />
                <span className="text-primary-200">{t('contact.email')}</span>
              </div>
              <div className="flex items-center space-x-3">
                <MapPin className="h-5 w-5 text-primary-200" />
                <span className="text-primary-200">{t('contact.address')}</span>
              </div>
            </div>
          </animated.div>

          {/* Quick Links */}
          <animated.div
            style={fadeInDelayed(200)}
          >
            <h4 className="text-lg font-semibold mb-4">{t('footer.links.title')}</h4>
            <div className="space-y-2">
              {footerLinks.map((link) => (
                <a
                  key={link.key}
                  href={link.href}
                  className="block text-primary-200 hover:text-white transition-colors hover:translate-x-1 transform transition-transform"
                >
                  {t(`footer.links.${link.key}`)}
                </a>
              ))}
            </div>
          </animated.div>
        </div>

        {/* Bottom Bar */}
        <animated.div
          style={fadeInDelayed(300)}
          className="border-t border-primary-800 mt-8 pt-8 text-center"
        >
          <p className="text-primary-200">
            {t('footer.copyright')}
          </p>
        </animated.div>
      </div>
    </footer>
  )
}