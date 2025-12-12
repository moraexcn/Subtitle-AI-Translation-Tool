import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Header.css';

const Header = () => {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <header className="app-header">
      <div className="header-container">
        {/* Logo 部分 */}
        <div className="header-logo" onClick={() => window.location.href = '/'} style={{ cursor: 'pointer' }}>
          <svg width="32" height="32" viewBox="0 0 32 32" className="logo-icon">
            <rect width="32" height="32" fill="#2196F3" rx="6"/>
            <text x="16" y="22" textAnchor="middle" fill="white" fontFamily="Arial, sans-serif" fontSize="14" fontWeight="bold">译</text>
          </svg>
          <div className="logo-text-container">
            <div className="logo-main-text">字幕AI翻译工具</div>
            <div className="logo-subtitle">支持SRT字幕文件的AI翻译，数据完全本地存储</div>
          </div>
        </div>

        {/* 导航菜单和开始使用按钮容器 */}
        <div className="nav-buttons-container">
          {/* 桌面菜单 */}
          <nav className="header-nav desktop-menu">
            <ul className="nav-menu">
              <li><a href="/introduction" onClick={(e) => { e.preventDefault(); navigate('/introduction'); }}>工具介绍</a></li>
              <li><a href="/documentation" onClick={(e) => { e.preventDefault(); navigate('/documentation'); }}>项目文档</a></li>
              <li><a href="/" target="_blank" rel="noopener noreferrer">菜单按钮</a></li>
            </ul>
          </nav>

          {/* 开始使用按钮 */}
          <button 
            className="start-button"
            onClick={() => navigate('/')}
          >
            开始使用
          </button>
        </div>

        {/* 移动端菜单按钮 */}
        <button 
          className="mobile-menu-toggle"
          onClick={toggleMenu}
          aria-label="切换菜单"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        {/* 移动端侧边栏菜单 */}
        <div className={`mobile-menu-overlay ${isMenuOpen ? 'active' : ''}`} onClick={toggleMenu}>
          <nav className={`mobile-menu ${isMenuOpen ? 'active' : ''}`} onClick={(e) => e.stopPropagation()}>

            <ul className="mobile-nav-menu">
              <li><a href="/introduction" onClick={(e) => { e.preventDefault(); navigate('/introduction'); toggleMenu(); }}>工具介绍</a></li>
              <li><a href="/documentation" onClick={(e) => { e.preventDefault(); navigate('/documentation'); toggleMenu(); }}>项目文档</a></li>
              <li><a href="/" target="_blank" rel="noopener noreferrer" onClick={toggleMenu}>菜单按钮</a></li>
              <li>
                <button 
                  className="mobile-start-button"
                  onClick={() => { navigate('/'); toggleMenu(); }}
                >
                  开始使用
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;