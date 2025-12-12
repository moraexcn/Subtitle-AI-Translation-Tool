import React from 'react';
import './Footer.css';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  
  return (
    <footer className="footer">
      <div className="footer-content">
        <p>
          © {currentYear}{" "}
          <a href="#" target="_blank" rel="noopener noreferrer">
            字幕AI翻译工具
          </a> - <span className="copyright-text">版权所有</span>
        </p>
        <div className="footer-links">
          <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">
            ICP备案号：
          </a>
          <a href="http://www.beian.gov.cn/" target="_blank" rel="noopener noreferrer">
            公安备案号：
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;