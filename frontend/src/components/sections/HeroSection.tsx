import React, { useMemo } from 'react'
import { Button, Card, Space, Typography, Row, Col, Statistic } from 'antd'
import { CalendarOutlined, ClockCircleOutlined, UserOutlined, StarFilled, ArrowRightOutlined, CheckCircleOutlined, BookOutlined } from '@ant-design/icons'
import { useLanguage } from '../../contexts/LanguageContext'
import { Link } from 'react-router-dom'

const { Title, Paragraph } = Typography

export const HeroSection: React.FC = () => {
  const { t } = useLanguage()

  const features = useMemo(() => [
    { icon: BookOutlined, text: t('hero.features.easy') },
    { icon: ClockCircleOutlined, text: t('hero.features.flexible') },
    { icon: UserOutlined, text: t('hero.features.reliable') },
    { icon: CheckCircleOutlined, text: t('hero.features.convenient') }
  ], [t])


  return (
    <section id="home" style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      background: 'linear-gradient(to bottom right, #ffffff, #f3f4f6, #e5e7eb)',
      position: 'relative',
      padding: '80px 0',
    }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px', width: '100%' }}>
        <Row gutter={[48, 48]} align="middle">
          <Col xs={24} lg={12}>
            <Space orientation="vertical" size="large" style={{ width: '100%' }}>
              {/* Badge */}
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                color: '#3B82F6',
                padding: '8px 16px',
                borderRadius: 20,
                fontSize: 14,
                fontWeight: 500,
              }}>
                <CalendarOutlined />
                <span>{t('hero.badge')}</span>
              </div>

              {/* Main Title */}
              <Title level={1} style={{ 
                fontSize: 'clamp(2rem, 5vw, 3.75rem)',
                fontWeight: 700,
                margin: 0,
              }}>
                {t('hero.title')}
              </Title>

              {/* Subtitle */}
              <Paragraph style={{ 
                fontSize: 20,
                fontWeight: 500,
                color: '#374151',
                margin: 0,
              }}>
                {t('hero.subtitle')}
              </Paragraph>

              {/* Description */}
              <Paragraph style={{ 
                fontSize: 18,
                color: '#6b7280',
                margin: 0,
              }}>
                {t('hero.description')}
              </Paragraph>

              {/* Features Grid */}
              <Row gutter={[16, 16]}>
                {features.map((feature, index) => (
                  <Col xs={12} key={index}>
                    <Card
                      size="small"
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.8)',
                        backdropFilter: 'blur(10px)',
                        borderRadius: 8,
                      }}
                      styles={{ body: { padding: 12 } }}
                    >
                      <Space>
                        <div style={{
                          background: 'linear-gradient(135deg, #3B82F6 0%, #6366F1 100%)',
                          padding: 8,
                          borderRadius: 8,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <feature.icon style={{ fontSize: 20, color: '#fff' }} />
                        </div>
                        <span style={{ fontSize: 14, fontWeight: 500 }}>{feature.text}</span>
                      </Space>
                    </Card>
                  </Col>
                ))}
              </Row>

              {/* CTA Buttons */}
              <Space size="middle" wrap>
                <Link to="/auth">
                  <Button
                    type="primary"
                    size="large"
                    icon={<ArrowRightOutlined />}
                    style={{
                      height: 56,
                      fontSize: 18,
                      fontWeight: 600,
                      padding: '0 32px',
                      minWidth: 200,
                    }}
                  >
                    {t('hero.cta')}
                  </Button>
                </Link>
                <Link to="/auth">
                  <Button
                    size="large"
                    icon={<CalendarOutlined />}
                    style={{
                      height: 56,
                      fontSize: 18,
                      fontWeight: 600,
                      padding: '0 32px',
                      minWidth: 200,
                    }}
                  >
                    {t('hero.viewSchedule')}
                  </Button>
                </Link>
              </Space>
            </Space>
          </Col>

          {/* Right Column - Visual */}
          <Col xs={24} lg={12}>
            <Card
              style={{
                borderRadius: 16,
                boxShadow: '0 10px 40px rgba(59, 130, 246, 0.2)',
              }}
              styles={{ body: { padding: 32 } }}
            >
              <Space orientation="vertical" size="large" style={{ width: '100%' }}>
                {/* Booking Illustration */}
                <div style={{
                  width: '100%',
                  height: 192,
                  background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(99, 102, 241, 0.2))',
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <CalendarOutlined style={{ fontSize: 96, color: '#3B82F6' }} />
                </div>

                {/* Stats */}
                <Row gutter={16}>
                  <Col span={12}>
                    <Statistic
                      title={t('features.stats.bookings')}
                      value={1000}
                      suffix="+"
                      styles={{ content: { color: '#3B82F6', fontSize: 24, fontWeight: 700 } }}
                    />
                  </Col>
                  <Col span={12}>
                    <Statistic
                      title={t('features.stats.clients')}
                      value={99}
                      suffix="%"
                      styles={{ content: { color: '#10b981', fontSize: 24, fontWeight: 700 } }}
                    />
                  </Col>
                </Row>

                {/* Testimonial */}
                <Card
                  style={{
                    backgroundColor: 'rgba(59, 130, 246, 0.05)',
                    borderRadius: 8,
                  }}
                  styles={{ body: { padding: 16 } }}
                >
                  <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                    <div>
                      {[...Array(5)].map((_, i) => (
                        <StarFilled key={i} style={{ color: '#3B82F6', fontSize: 16 }} />
                      ))}
                    </div>
                    <Paragraph style={{ 
                      fontSize: 14,
                      fontStyle: 'italic',
                      color: '#374151',
                      margin: 0,
                    }}>
                      {t('hero.testimonial.quote')}
                    </Paragraph>
                    <Paragraph style={{ 
                      fontSize: 12,
                      color: '#9ca3af',
                      margin: 0,
                    }}>
                      {t('hero.testimonial.author')}
                    </Paragraph>
                  </Space>
                </Card>
              </Space>
            </Card>
          </Col>
        </Row>
      </div>
    </section>
  )
}