import React, { useState } from 'react'
import { Layout, Button, Menu, Space } from 'antd'
import { CalendarOutlined, MenuOutlined, GlobalOutlined, LoginOutlined } from '@ant-design/icons'
import { useLanguage } from '../../contexts/LanguageContext'
import { Link, useLocation } from 'react-router-dom'
import type { MenuProps } from 'antd'

const { Header: AntHeader } = Layout

export const Header: React.FC = () => {
  const { t, currentLanguage, changeLanguage } = useLanguage()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const location = useLocation()

  console.log('[Header] Render - currentLanguage:', currentLanguage, 'translation test:', t('app.title'))

  const navItems: MenuProps['items'] = [
    { key: 'home', label: <a href="#home">{t('navigation.home')}</a> },
    { key: 'booking', label: <a href="#booking">{t('navigation.booking')}</a> },
    { key: 'instructors', label: <a href="#instructors">{t('navigation.instructors')}</a> },
    { key: 'about', label: <a href="#about">{t('navigation.about')}</a> },
    { key: 'contact', label: <a href="#contact">{t('navigation.contact')}</a> },
  ]

  const handleLanguageToggle = () => {
    const newLanguage = currentLanguage === 'ru' ? 'kz' : 'ru'
    console.log('[Header] Language toggle clicked')
    console.log('[Header] Current language:', currentLanguage)
    console.log('[Header] Switching to:', newLanguage)
    changeLanguage(newLanguage)
  }

  return (
    <AntHeader 
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        backgroundColor: '#fff',
        borderBottom: '1px solid #e5e7eb',
        padding: '0 24px',
        height: 64,
        lineHeight: '64px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Link 
        to="/" 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 12,
          textDecoration: 'none',
        }}
      >
        <div style={{
          background: 'linear-gradient(135deg, #3B82F6 0%, #6366F1 100%)',
          padding: 8,
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <CalendarOutlined style={{ fontSize: 24, color: '#fff' }} />
        </div>
        <div>
          <h1 style={{ 
            margin: 0, 
            fontSize: 20, 
            fontWeight: 'bold', 
            color: '#111827',
            lineHeight: 1.2,
          }}>
            {t('app.title')}
          </h1>
          <p style={{ 
            margin: 0, 
            fontSize: 12, 
            color: '#6b7280',
            lineHeight: 1.2,
          }}>
            {t('app.subtitle')}
          </p>
        </div>
      </Link>

      {/* Desktop Navigation */}
      {location.pathname !== '/auth' && (
        <Menu
          mode="horizontal"
          items={navItems}
          style={{
            flex: 1,
            minWidth: 0,
            justifyContent: 'flex-end',
            border: 'none',
            backgroundColor: 'transparent',
          }}
          className="hidden md:flex"
        />
      )}

      {/* Right side actions */}
      <Space size="middle">
        {location.pathname !== '/auth' && (
          <Link to="/auth">
            <Button 
              type="primary" 
              icon={<LoginOutlined />}
              className="hidden md:inline-flex"
            >
              {t('auth.login.tab')}
            </Button>
          </Link>
        )}

        <Button 
          icon={<GlobalOutlined />}
          onClick={handleLanguageToggle}
          style={{ display: 'flex', alignItems: 'center', gap: 4 }}
        >
          {currentLanguage === 'ru' ? 'ҚАЗ' : 'РУС'}
        </Button>

        {location.pathname !== '/auth' && (
          <Button
            type="text"
            icon={<MenuOutlined />}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden"
          />
        )}
      </Space>

      {/* Mobile Menu */}
      {location.pathname !== '/auth' && isMenuOpen && (
        <div 
          style={{
            position: 'absolute',
            top: 64,
            left: 0,
            right: 0,
            backgroundColor: '#fff',
            borderTop: '1px solid #e5e7eb',
            padding: '16px 24px',
            display: 'block',
          }}
          className="md:hidden"
        >
          <Menu
            mode="vertical"
            items={navItems}
            style={{ border: 'none' }}
            onClick={() => setIsMenuOpen(false)}
          />
          <Link to="/auth" style={{ marginTop: 16, display: 'block' }}>
            <Button type="primary" block icon={<LoginOutlined />}>
              {t('auth.login.tab')}
            </Button>
          </Link>
        </div>
      )}
    </AntHeader>
  )
}