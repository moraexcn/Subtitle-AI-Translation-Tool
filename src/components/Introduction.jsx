import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import SEO from './SEO';
import './Introduction.css';

const Introduction = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  return (
    <div className="introduction-container">
      <SEO 
        title="工具介绍 - 字幕AI翻译工具 | 功能特性与使用指南"
        description="了解字幕AI翻译工具的核心功能、使用流程和优势特性。专业的SRT字幕文件翻译解决方案，支持多AI引擎和多种输出格式。"
        keywords="字幕翻译工具介绍,功能特性,使用流程,SRT翻译,AI翻译工具,DeepSeek翻译"
        canonical=""
      />
      <div className="container">
        <Header />
      </div>
      
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">字幕AI翻译工具</h1>
          <p className="hero-subtitle">基于DeepSeek AI的智能字幕翻译解决方案</p>
          <p className="hero-description">
            专业的SRT字幕文件翻译工具，支持多语言、多格式输出，数据完全本地处理，保障您的隐私安全
          </p>
          <button 
            className="hero-button"
            onClick={() => navigate('/')}
          >
            立即体验
          </button>
        </div>
      </section>

      {/* Features Grid */}
      <section className="features-section">
        <div className="container">
          <h2 className="section-title">核心功能特性</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="card-icon">🤖</div>
              <h3>AI智能翻译</h3>
              <p>基于DeepSeek AI的强大翻译引擎，提供准确流畅的字幕翻译服务</p>
            </div>
            
            <div className="feature-card">
              <div className="card-icon">⚡</div>
              <h3>多线程加速</h3>
              <p>支持并发翻译处理，大幅提升翻译速度，节省您的宝贵时间</p>
            </div>
            
            <div className="feature-card">
              <div className="card-icon">🎯</div>
              <h3>多种输出格式</h3>
              <p>支持原文、译文、双语对照等多种输出模式，满足不同需求</p>
            </div>
            
            <div className="feature-card">
              <div className="card-icon">🔒</div>
              <h3>隐私安全保障</h3>
              <p>所有数据处理均在本地完成，保护您的文件安全和隐私信息</p>
            </div>
            
            <div className="feature-card">
              <div className="card-icon">📱</div>
              <h3>响应式设计</h3>
              <p>完美适配桌面端和移动端设备，随时随地处理字幕文件</p>
            </div>
            
            <div className="feature-card">
              <div className="card-icon">🔄</div>
              <h3>实时预览编辑</h3>
              <p>翻译过程中实时查看结果，支持单条字幕编辑和校对</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="workflow-section">
        <div className="container">
          <h2 className="section-title">使用流程</h2>
          <div className="workflow-steps">
            <div className="workflow-step">
              <div className="step-number">1</div>
              <h3>上传字幕文件</h3>
              <p>选择或拖拽SRT格式的字幕文件到上传区域</p>
            </div>
            
            <div className="workflow-step">
              <div className="step-number">2</div>
              <h3>配置参数</h3>
              <p>设置翻译引擎、目标语言和API密钥等参数</p>
            </div>
            
            <div className="workflow-step">
              <div className="step-number">3</div>
              <h3>开始翻译</h3>
              <p>一键启动翻译过程，实时查看翻译进度</p>
            </div>
            
            <div className="workflow-step">
              <div className="step-number">4</div>
              <h3>下载结果</h3>
              <p>选择需要的输出格式，下载翻译完成的字幕文件</p>
            </div>
          </div>
        </div>
      </section>


      {/* Call to Action */}
      <section className="cta-section">
        <div className="container">
          <h2>让我们开始翻译字幕</h2>
          <p>立即体验专业的字幕翻译工具，提升您的工作效率</p>
          <div className="cta-buttons">
            <button 
              className="cta-button"
              onClick={() => navigate('/')}
            >
              开始使用
            </button>
            <button 
              className="cta-button secondary"
              onClick={() => navigate('/documentation')}
            >
              项目文档
            </button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Introduction;