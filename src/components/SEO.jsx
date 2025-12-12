import React, { useEffect } from 'react';

/**
 * SEO组件 - 用于管理页面标题和meta标签
 * @param {Object} props - 组件属性
 * @param {string} props.title - 页面标题
 * @param {string} props.description - 页面描述
 * @param {string} props.keywords - 关键词
 * @param {string} props.canonical - 规范链接
 */
const SEO = ({ 
  title = '字幕AI翻译工具 - 智能字幕翻译解决方案',
  description = '专业的网页版字幕翻译工具，支持DeepSeek等多AI引擎，提供SRT字幕文件解析、智能翻译、双语输出等功能。免费在线使用，无需安装。',
  keywords = '字幕翻译,SRT翻译,AI翻译,DeepSeek,双语字幕,字幕工具,在线翻译,字幕文件处理',
  canonical = ''
}) => {
  useEffect(() => {
    // 设置页面标题
    document.title = title;
    
    // 更新或创建meta标签
    const updateMetaTag = (name, content) => {
      let meta = document.querySelector(`meta[name="${name}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = name;
        document.head.appendChild(meta);
      }
      meta.content = content;
    };
    
    // 更新description和keywords
    updateMetaTag('description', description);
    updateMetaTag('keywords', keywords);
    
    // 更新canonical链接
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonical;
    
    // 添加结构化数据
    const structuredData = {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      "name": title,
      "description": description,
      "url": canonical,
      "applicationCategory": "UtilityApplication",
      "operatingSystem": "Web Browser",
      "permissions": "browser",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
      },
      "author": {
        "@type": "Organization",
        "name": "字幕翻译工具团队"
      },
      "featureList": [
        "SRT字幕文件解析",
        "多AI引擎翻译支持",
        "双语输出模式",
        "在线预览编辑",
        "本地文件处理"
      ]
    };
    
    // 移除旧的structured data
    const oldScript = document.querySelector('script[type="application/ld+json"]');
    if (oldScript) {
      oldScript.remove();
    }
    
    // 添加新的structured data
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(structuredData);
    document.head.appendChild(script);
    
  }, [title, description, keywords, canonical]);
  
  return null;
};

export default SEO;