import React from 'react';
import ReactMarkdown from 'react-markdown';
import Header from './Header';
import Footer from './Footer';
import SEO from './SEO';
import './Documentation.css';

const Documentation = () => {
  const markdownContent = `
# 字幕AI翻译工具

一个基于React + Vite的现代化网页版字幕文件翻译工具，支持多AI引擎翻译SRT字幕文件，具备完整的SEO优化和响应式设计。

## 重要提醒

**免责声明：**
- 本项目由AI辅助生成，可能存在未发现的错误和稳定性问题
- 使用AI翻译服务可能产生费用，请自行监控API使用情况
- 翻译质量和准确性受限于所使用的AI模型，对翻译结果不做任何保证
- 请勿使用本工具处理敏感或机密内容
- 建议在使用前进行充分的测试和验证

**使用风险：**
- 多线程功能可能不稳定，使用时请谨慎
- API密钥轮询功能需要自行承担多密钥管理风险
- 本地存储的配置信息可能存在安全性风险
- 建议在受控环境中使用本工具

## 功能特性

### 核心功能
- **SRT字幕文件解析和编辑** - 完整支持SRT格式解析和单条字幕编辑
- **多AI引擎支持** - DeepSeek、自定义API端点
- **智能翻译引擎** - 基于深度学习的准确翻译
- **本地数据处理** - 所有处理在浏览器端完成，保障隐私安全
- **实时预览编辑** - 翻译过程中实时查看和编辑结果

### 输出模式
- **仅原文** - 保留原始字幕文本
- **仅译文** - 只保留翻译后的文本  
- **双语对照（原文在上）** - 原文在上方，译文在下方
- **双语对照（译文在上）** - 译文在上方，原文在下方

### 高级功能
- **多线程加速** - 并发翻译处理，大幅提升速度（需谨慎使用）
- **单条字幕编辑** - 支持单独编辑和翻译某条字幕
- **自定义模型** - 支持DeepSeek和自定义模型名称
- **API密钥轮询** - 支持多个API密钥自动切换
- **翻译日志系统** - 完整的翻译过程记录和监控

### SEO优化功能
- **完整的Meta标签优化** - 标题、描述、关键词优化
- **Open Graph支持** - 社交媒体分享优化
- **结构化数据** - Schema.org JSON-LD结构化数据
- **响应式设计** - 适配桌面和移动设备

## 快速开始

### 源文件下载
- 下载源代码：\`\`

### 在线使用
直接访问部署版本：\`\`

### 本地开发
1.  **安装依赖**：
    \`\`\`bash
    npm install
    \`\`\`

2.  **启动开发服务器**：
    \`\`\`bash
    npm run dev
    \`\`\`

3.  **打开浏览器访问**：http://localhost:3000

### 生产构建
\`\`\`bash
npm run build
\`\`\`

## 使用指南

### 基础使用流程
1.  **上传文件** - 拖拽或点击上传SRT字幕文件
2.  **配置API** - 设置翻译引擎、API密钥和目标语言
3.  **开始翻译** - 点击翻译按钮启动翻译过程
4.  **预览结果** - 实时查看翻译进度和结果
5.  **下载文件** - 选择输出格式并下载翻译后的字幕

## 技术架构

### 前端技术栈
- **React 18** - 用户界面框架
- **Vite** - 构建工具和开发服务器
- **React Router** - 路由管理
- **CSS3** - 样式和响应式设计

### SEO优化技术
- **结构化数据** - JSON-LD Schema.org
- **Meta标签优化** - 动态meta标签管理
- **社交媒体集成** - Open Graph和Twitter Cards
- **响应式设计** - 移动端适配优化

## 隐私与安全

### 数据安全
- **本地处理** - 所有字幕文件在浏览器端处理
- **无云端存储** - 不与部署服务器进行任何云端存储或传输
- **API加密** - 所有API请求使用HTTPS加密

### 隐私保护
- **无数据收集** - 不收集用户数据
- **本地存储** - 配置信息存储在浏览器localStorage
- **透明处理** - 完整的处理过程日志记录

## 许可证

MIT License

## 技术支持

没有，建议通过AI工具自行解决
`;

  return (
    <div className="documentation-container">
      <SEO 
        title="项目文档 - 字幕AI翻译工具 | 完整使用指南"
        description="完整的字幕AI翻译工具使用文档，包含功能特性、使用指南、技术架构、隐私安全等信息。"
        keywords="字幕翻译文档,SRT翻译指南,AI翻译使用说明,字幕工具教程"
        canonical=""
      />
      <div className="container">
        <Header />
      </div>
      <div className="documentation-content">
        <div className="markdown-content">
          <ReactMarkdown>{markdownContent}</ReactMarkdown>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Documentation;