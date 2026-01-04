import React, { useMemo } from 'react'
import { useSpring, animated } from '@react-spring/web'
import { BookOpen, Clock, User, Headphones, Award, CheckCircle, Star } from 'lucide-react'
import { useLanguage } from '../../contexts/LanguageContext'

export const FeaturesSection: React.FC = () => {
  const { t } = useLanguage()

  const features = useMemo(() => [
    {
      icon: BookOpen,
      title: t('features.items.booking.title'),
      description: t('features.items.booking.description'),
      color: 'from-accent-blue to-accent-indigo'
    },
    {
      icon: Clock,
      title: t('features.items.schedule.title'),
      description: t('features.items.schedule.description'),
      color: 'from-accent-green to-accent-blue'
    },
    {
      icon: User,
      title: t('features.items.instructors.title'),
      description: t('features.items.instructors.description'),
      color: 'from-accent-purple to-accent-pink'
    },
    {
      icon: Headphones,
      title: t('features.items.support.title'),
      description: t('features.items.support.description'),
      color: 'from-accent-orange to-accent-red'
    }
  ], [t])

  const stats = useMemo(() => [
    { number: '1000+', label: t('features.stats.bookings') },
    { number: '99%', label: t('features.stats.clients') },
    { number: '24/7', label: t('features.stats.availability') },
    { number: '5 мин', label: t('features.stats.bookingTime') }
  ], [t])

  const benefits = useMemo(() => [
    t('benefits.items.0'),
    t('benefits.items.1'),
    t('benefits.items.2'),
    t('benefits.items.3'),
    t('benefits.items.4'),
    t('benefits.items.5')
  ], [t])

  const fadeUp = useSpring({
    from: { opacity: 0, y: 20 },
    to: { opacity: 1, y: 0 },
    config: { mass: 1, tension: 170, friction: 26 }
  })

  return (
    <section id="about" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <animated.div
          style={fadeUp}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-primary-900 mb-6">
            {t('features.title')}
          </h2>
          <div className="w-24 h-1 bg-gradient-primary mx-auto rounded-full"></div>
        </animated.div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-20">
          {features.map((feature, index) => (
            <animated.div
              key={`feature-${index}`}
              style={useSpring({
                from: { opacity: 0, y: 20 },
                to: { opacity: 1, y: 0 },
                delay: index * 70,
                config: { mass: 1, tension: 170, friction: 20 }
              })}
              className="bg-white rounded-xl shadow-card p-6 border border-primary-200 hover:shadow-card-lg hover:-translate-y-1 transition-all duration-300"
            >
              <div className={`w-12 h-12 bg-gradient-to-r ${feature.color} rounded-lg flex items-center justify-center mb-4`}>
                <feature.icon className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-primary-900 mb-3">
                {feature.title}
              </h3>
              <p className="text-primary-600 leading-relaxed">
                {feature.description}
              </p>
            </animated.div>
          ))}
        </div>

        {/* Stats Section */}
        <animated.div
          style={fadeUp}
          className="bg-gradient-to-r from-primary-900 to-primary-800 rounded-2xl p-8 md:p-12 mb-20"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <animated.div
                key={`stat-${index}`}
                style={useSpring({
                  from: { opacity: 0, scale: 0.9 },
                  to: { opacity: 1, scale: 1 },
                  delay: index * 70,
                  config: { mass: 1, tension: 160, friction: 20 }
                })}
                className="text-center"
              >
                <div className="text-3xl md:text-4xl font-bold text-white mb-2">
                  {stat.number}
                </div>
                <div className="text-primary-200">
                  {stat.label}
                </div>
              </animated.div>
            ))}
          </div>
        </animated.div>

        {/* Benefits Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <animated.div
            style={useSpring({
              from: { opacity: 0, x: -20 },
              to: { opacity: 1, x: 0 },
              config: { mass: 1, tension: 170, friction: 22 }
            })}
          >
            <h3 className="text-3xl font-bold text-primary-900 mb-6">
              {t('benefits.title')}
            </h3>
            <div className="space-y-4">
              {benefits.map((benefit, index) => (
                <animated.div
                  key={`benefit-${index}`}
                  style={useSpring({
                    from: { opacity: 0, x: -10 },
                    to: { opacity: 1, x: 0 },
                    delay: index * 50,
                    config: { mass: 1, tension: 170, friction: 18 }
                  })}
                  className="flex items-center space-x-3"
                >
                  <div className="bg-gradient-primary p-1 rounded-full">
                    <CheckCircle className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-primary-700 font-medium">{benefit}</span>
                </animated.div>
              ))}
            </div>
          </animated.div>

          <animated.div
            style={useSpring({
              from: { opacity: 0, x: 20 },
              to: { opacity: 1, x: 0 },
              config: { mass: 1, tension: 170, friction: 22 }
            })}
            className="relative"
          >
            <div className="bg-gradient-to-br from-primary-100 to-primary-200 rounded-2xl p-8 shadow-soft-lg">
              <div className="flex items-center space-x-4 mb-6">
                <div className="bg-gradient-primary p-3 rounded-full">
                  <Award className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-primary-900">Сертифицированные автошколы</h4>
                  <p className="text-primary-600">Одобрено профессиональными ассоциациями</p>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="bg-white/50 p-4 rounded-lg">
                  <h5 className="font-semibold text-primary-900 mb-2">{t('benefits.schools.guarantee.title')}</h5>
                  <p className="text-primary-700">
                    {t('benefits.schools.guarantee.description')}
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white/50 p-3 rounded-lg text-center">
                    <div className="text-2xl font-bold text-accent-blue mb-1">100+</div>
                    <p className="text-sm text-primary-700">{t('benefits.schools.partners')}</p>
                  </div>
                  
                  <div className="bg-white/50 p-3 rounded-lg text-center">
                    <div className="text-2xl font-bold text-accent-green mb-1">10+</div>
                    <p className="text-sm text-primary-700">{t('benefits.schools.experience')}</p>
                  </div>
                </div>
              </div>
            </div>
          </animated.div>
        </div>
      </div>
    </section>
  )
}