﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿ import React, { useState, useEffect, useRef } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import Header from './components/Header'
import FileUpload from './components/FileUpload'
import ConfigPanel from './components/ConfigPanel'
import SubtitlePreview from './components/SubtitlePreview'
import OutputOptions from './components/OutputOptions'
import PreviewModal from './components/PreviewModal'
import TranslationLog from './components/TranslationLog'
import CostWarningModal from './components/CostWarningModal'
import Introduction from './components/Introduction'
import Documentation from './components/Documentation'
import Footer from './components/Footer'
import SEO from './components/SEO'

function MainApp() {
  const location = useLocation();
  
  // 监听路由变化，实现平滑滚动和页面标题设置
  useEffect(() => {
    if (location.hash) {
      const element = document.querySelector(location.hash);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // 设置页面标题
    let pageTitle = '字幕AI翻译工具';
    if (location.pathname === '/introduction') {
      pageTitle = '工具介绍 - 字幕AI翻译工具';
    } else if (location.pathname === '/documentation') {
      pageTitle = '项目文档 - 字幕AI翻译工具';
    } else if (location.pathname === '/') {
      pageTitle = '字幕AI翻译工具 - 智能字幕翻译解决方案';
    }
    document.title = pageTitle;
  }, [location]);
  const [subtitles, setSubtitles] = useState([])
  const [config, setConfig] = useState({
    engine: 'deepseek',
    apiKey: '',
    baseURL: '',
    model: 'deepseek-chat',
    targetLang: '中文'
  })
  const [outputMode, setOutputMode] = useState('bilingual_original_first')
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [editingSubtitle, setEditingSubtitle] = useState(null)
  const [translationStatus, setTranslationStatus] = useState('idle') // idle, translating, completed
  const [currentTranslating, setCurrentTranslating] = useState(null)
  const [translationLogs, setTranslationLogs] = useState([])
  const [showTranslationLog, setShowTranslationLog] = useState(false)
  const [translatedCount, setTranslatedCount] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [showCostWarning, setShowCostWarning] = useState(false)
  const [multithreadMode, setMultithreadMode] = useState(false)
  const [maxThreads, setMaxThreads] = useState(3)
  // 使用原子操作的密钥轮询计数器
  const keyIndexRef = useRef(0)

  const [previewModalFilter, setPreviewModalFilter] = useState('all') // all, translated, untranslated
  const [detectedSourceLang, setDetectedSourceLang] = useState(null) // 检测到的源语言

  // 页面刷新和关闭警告状态
  const [showPageLeaveWarning, setShowPageLeaveWarning] = useState(false)
  const [pageLeaveWarningCallback, setPageLeaveWarningCallback] = useState(null)



  useEffect(() => {
    // 从localStorage加载配置
    const savedConfig = localStorage.getItem('subtitleTranslatorConfig')
    if (savedConfig) {
      setConfig(JSON.parse(savedConfig))
    }

    // 确保多线程开关默认关闭（仅在首次加载时）
    if (!localStorage.getItem('multithreadEnabled')) {
      localStorage.setItem('multithreadEnabled', 'false')
    }
    
    // 确保API密钥轮询开关默认关闭（仅在首次加载时）
    if (!localStorage.getItem('apiKeyRotationEnabled')) {
      localStorage.setItem('apiKeyRotationEnabled', 'false')
    }

    // 检查是否显示费用警告
    const dontShowCostWarning = localStorage.getItem('dontShowCostWarning')
    if (!dontShowCostWarning) {
      setShowCostWarning(true)
    }

    // 添加页面离开警告监听
    const handleBeforeUnload = (e) => {
      if (translationStatus === 'translating') {
        e.preventDefault()
        e.returnValue = '翻译正在进行中，确定要离开页面吗？'
        return '翻译正在进行中，确定要离开页面吗？'
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [translationStatus])



  useEffect(() => {
    // 保存配置到localStorage
    localStorage.setItem('subtitleTranslatorConfig', JSON.stringify(config))
  }, [config])

  const handleFileUpload = (parsedSubtitles) => {
    setSubtitles(parsedSubtitles)
    setTranslationStatus('idle')
    setTranslatedCount(0)
    setCurrentTranslating(null)
    setTranslationLogs([]) // 重置翻译日志
    setCurrentPage(1) // 重置预览页码
    setPreviewModalFilter('all') // 重置预览过滤器
    setDetectedSourceLang(null); // 重置检测到的源语言
    
    // 文件上传后立即检测整个文件的源语言
    if (parsedSubtitles.length > 0) {
      detectCompleteFileLanguage(parsedSubtitles);
    }
  }

  const handleConfigChange = (newConfig) => {
    setConfig(newConfig)
  }

  // 完整文件语言检测 - 高性能完整检测所有字幕
  const detectCompleteFileLanguage = async (subtitles) => {
    if (subtitles.length === 0) return;
    
    console.log(`开始完整检测文件语言，共 ${subtitles.length} 条字幕`);
    
    // 使用高性能语言检测，避免阻塞UI
    setTimeout(() => {
      const languageCounts = {};
      let totalChecked = 0;
      let totalCharacters = 0;
      
      // 批量处理字幕，每100条为一组避免阻塞
      const processBatch = (startIndex, batchSize) => {
        const endIndex = Math.min(startIndex + batchSize, subtitles.length);
        
        for (let i = startIndex; i < endIndex; i++) {
          const subtitle = subtitles[i];
          if (subtitle.text && subtitle.text.trim().length > 3) {
            const detectedLangs = detectMultipleLanguages(subtitle.text);
            
            // 统计字符数用于权重计算
            const charCount = subtitle.text.length;
            totalCharacters += charCount;
            
            // 处理多语言混合的单条字幕，按字符长度加权
            for (const lang of detectedLangs) {
              languageCounts[lang] = (languageCounts[lang] || 0) + charCount;
            }
            
            if (detectedLangs.length > 0) {
              totalChecked++;
            }
          }
        }
        
        // 更新进度（可选）
        if (endIndex % 500 === 0 || endIndex === subtitles.length) {
          console.log(`语言检测进度: ${endIndex}/${subtitles.length}`);
        }
        
        // 继续处理下一批
        if (endIndex < subtitles.length) {
          setTimeout(() => processBatch(endIndex, batchSize), 0);
        } else {
          // 所有字幕处理完成
          finishLanguageDetection(languageCounts, totalChecked, totalCharacters, subtitles.length);
        }
      };
      
      // 开始批量处理，每批100条
      processBatch(0, 100);
    }, 0);
  };

  // 完成语言检测并计算结果
  const finishLanguageDetection = (languageCounts, totalChecked, totalCharacters, totalSubtitles) => {
    if (totalChecked === 0 || totalCharacters === 0) return;
    
    // 计算语言比例（基于字符数加权）
    const languagePercentages = {};
    const totalWeightedCount = Object.values(languageCounts).reduce((sum, count) => sum + count, 0);
    
    for (const [lang, count] of Object.entries(languageCounts)) {
      languagePercentages[lang] = parseFloat((count / totalWeightedCount * 100).toFixed(1));
    }
    
    // 找出主要语言
    let mainLanguage = null;
    let maxPercentage = 0;
    
    for (const [lang, percentage] of Object.entries(languagePercentages)) {
      if (percentage > maxPercentage) {
        maxPercentage = percentage;
        mainLanguage = lang;
      }
    }
    
    // 智能判断语言类型
    let finalMainLanguage;
    if (maxPercentage >= 80) {
      // 单一主导语言（超过80%）
      finalMainLanguage = mainLanguage;
    } else if (maxPercentage >= 60) {
      // 主要语言但有一定混合
      finalMainLanguage = mainLanguage;
    } else {
      // 多语言混合
      finalMainLanguage = 'mixed';
    }
    
    // 存储检测结果
    setDetectedSourceLang({
      mainLanguage: finalMainLanguage,
      languageCounts,
      languagePercentages,
      totalChecked,
      totalSubtitles,
      totalCharacters,
      isCompleteDetection: true,
      detectionMethod: 'complete_file_weighted'
    });
    
    console.log('完整文件语言检测完成:', {
      mainLanguage: finalMainLanguage,
      languagePercentages,
      totalChecked,
      totalSubtitles,
      detectionMethod: '完整文件检测（字符加权）'
    });
  };

  // 改进的多语言检测算法 - 更准确的多语言识别
  const detectMultipleLanguages = (text) => {
    if (!text || text.trim().length === 0) return [];
    
    const cleanedText = text.trim();
    const detectedLanguages = new Set();
    
    // 首先使用整体检测作为基准
    const overallLang = detectLanguageLocally(cleanedText);
    if (overallLang) {
      detectedLanguages.add(overallLang);
    }
    
    // 如果文本较长（超过10字符），进行详细的多语言分析
    if (cleanedText.length > 10) {
      const chars = cleanedText.split('');
      let currentLang = null;
      let langStartIndex = -1;
      
      // 第一遍：识别明显的语言区块
      for (let i = 0; i < chars.length; i++) {
        const charLang = detectSingleCharLanguage(chars[i]);
        
        if (charLang) {
          if (currentLang !== charLang) {
            // 语言切换，处理前一个语言区块
            if (currentLang && langStartIndex >= 0 && (i - langStartIndex) >= 2) {
              detectedLanguages.add(currentLang);
            }
            currentLang = charLang;
            langStartIndex = i;
          }
        } else {
          // 非语言字符，结束当前语言区块
          if (currentLang && langStartIndex >= 0 && (i - langStartIndex) >= 2) {
            detectedLanguages.add(currentLang);
          }
          currentLang = null;
          langStartIndex = -1;
        }
      }
      
      // 处理最后一个语言区块
      if (currentLang && langStartIndex >= 0 && (chars.length - langStartIndex) >= 2) {
        detectedLanguages.add(currentLang);
      }
    }
    
    // 第二遍：基于词汇的多语言检测（处理短文本）
    if (detectedLanguages.size <= 1 && cleanedText.length > 3) {
      // 检测混合词汇模式
      const mixedPatterns = [
        // 中英混合
        { regex: /[\u4e00-\u9fff]+[a-zA-Z]+| [a-zA-Z]+[\u4e00-\u9fff]+/g, langs: ['中文', '英文'] },
        // 中日混合
        { regex: /[\u4e00-\u9fff]+[\u3040-\u309f\u30a0-\u30ff]+|[\u3040-\u309f\u30a0-\u30ff]+[\u4e00-\u9fff]+/g, langs: ['中文', '日文'] },
        // 中韩混合
        { regex: /[\u4e00-\u9fff]+[\uac00-\ud7af]+|[\uac00-\ud7af]+[\u4e00-\u9fff]+/g, langs: ['中文', '韩文'] }
      ];
      
      for (const pattern of mixedPatterns) {
        if (pattern.regex.test(cleanedText)) {
          pattern.langs.forEach(lang => detectedLanguages.add(lang));
        }
      }
    }
    
    return Array.from(detectedLanguages);
  };

  // 单个字符的语言检测
  const detectSingleCharLanguage = (char) => {
    const code = char.charCodeAt(0);
    
    // 中文检测（扩展范围）
    if (code >= 0x4E00 && code <= 0x9FFF) return '中文'; // 基本汉字
    if (code >= 0x3400 && code <= 0x4DBF) return '中文'; // 扩展A
    if (code >= 0x20000 && code <= 0x2A6DF) return '中文'; // 扩展B
    if (code >= 0x2A700 && code <= 0x2B73F) return '中文'; // 扩展C
    if (code >= 0x2B740 && code <= 0x2B81F) return '中文'; // 扩展D
    if (code >= 0x2B820 && code <= 0x2CEAF) return '中文'; // 扩展E
    
    // 英文检测
    if ((code >= 0x0041 && code <= 0x005A) || (code >= 0x0061 && code <= 0x007A)) return '英文';
    
    // 日文检测
    if (code >= 0x3040 && code <= 0x309F) return '日文'; // 平假名
    if (code >= 0x30A0 && code <= 0x30FF) return '日文'; // 片假名
    if (code >= 0x31F0 && code <= 0x31FF) return '日文'; // 片假名音标扩展
    if (code >= 0xFF65 && code <= 0xFF9F) return '日文'; // 半角片假名
    
    // 韩文检测
    if (code >= 0xAC00 && code <= 0xD7AF) return '韩文'; // 韩文音节
    if (code >= 0x1100 && code <= 0x11FF) return '韩文'; // 韩文字母
    if (code >= 0x3130 && code <= 0x318F) return '韩文'; // 韩文兼容字母
    
    return null;
  };

  const downloadSRT = (content, filename) => {
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleDownload = () => {
    let content = ''
    let filename = 'download.srt' // 默认文件名
    
    switch (outputMode) {
      case 'original_only':
        content = subtitles.map(sub => `${sub.index}\n${sub.timecode}\n${sub.text}`).join('\n\n')
        filename = 'original.srt'
        break
        
      case 'translated_only':
        content = subtitles.map(sub => `${sub.index}\n${sub.timecode}\n${sub.translatedText}`).join('\n\n')
        filename = 'translated.srt'
        break
        
      case 'bilingual_original_first':
        content = subtitles.map(sub => `${sub.index}\n${sub.timecode}\n${sub.text}\n${sub.translatedText}`).join('\n\n')
        filename = 'bilingual_original_first.srt'
        break
        
      case 'bilingual_translated_first':
        content = subtitles.map(sub => `${sub.index}\n${sub.timecode}\n${sub.translatedText}\n${sub.text}`).join('\n\n')
        filename = 'bilingual_translated_first.srt'
        break
    }
    
    // 执行实际下载
    downloadSRT(content, filename)
  }

  // 打开编辑模态框
  const openPreviewModal = () => {
    if (subtitles.length === 0) {
      showAlertDialog('请先上传字幕文件', 'error')
      return
    }
    setShowPreviewModal(true)
    setCurrentPage(1)
  }

  // 关闭编辑模态框
  const closePreviewModal = () => {
    setShowPreviewModal(false)
    setEditingSubtitle(null)
  }

  // 更新字幕文本
  const updateSubtitleText = (index, field, value) => {
    const updatedSubtitles = [...subtitles]
    updatedSubtitles[index][field] = value
    setSubtitles(updatedSubtitles)
  }

  // 单独翻译某条字幕（浏览器直接请求API）
  const translateSingle = async (index) => {
    if (!config.apiKey) {
      showAlertDialog('请先配置API密钥', 'error')
      return
    }

    try {
      const translatedText = await translateTextDirectly(subtitles[index].text, config, 3)
      const updatedSubtitles = [...subtitles]
      updatedSubtitles[index].translatedText = translatedText
      setSubtitles(updatedSubtitles)
      showAlertDialog('单条翻译完成', 'success')
    } catch (error) {
      console.error('单条翻译失败:', error);
      showAlertDialog(`翻译失败: ${error.message || '未知错误'}`, 'error');
    }
  }

  // 分页相关函数
  const totalPages = Math.ceil(subtitles.length / 10)
  const currentSubtitles = subtitles.slice((currentPage - 1) * 10, currentPage * 10)

  const nextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1)
    }
  }

  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1)
    }
  }

  const jumpToPage = (pageNum) => {
    if (pageNum >= 1 && pageNum <= totalPages) {
      setCurrentPage(pageNum)
    }
  }

  // 添加日志记录
  const addLog = (message, type = 'info', details = null) => {
    const log = {
      timestamp: Date.now(),
      message,
      type,
      details
    }
    setTranslationLogs(prev => [...prev, log])
  }



  // 检测原文是否与目标语言相同
  const detectSourceLanguage = async (text) => {
    if (!config.apiKey || !text) {
      return null;
    }
    
    const trimmedText = text.toString().trim();
    if (trimmedText.length === 0) {
      return null;
    }

    try {
      const baseURL = config.baseURL?.trim() || 'https://api.deepseek.com';
      const apiUrl = baseURL ? `${baseURL.replace(/\/+$/, '')}/v1/chat/completions` : 'https://api.deepseek.com/v1/chat/completions';
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: config.model || 'deepseek-chat',
          messages: [
            { 
              role: 'system', 
              content: '你是一个语言检测助手。请分析用户提供的文本，只返回文本的语言名称（如：中文、英文、日文等），不要添加任何解释或额外信息。' 
            },
            { role: 'user', content: text }
          ],
          max_tokens: 10,
          temperature: 0.1
        })
      });

      if (!response.ok) {
        throw new Error(`API请求失败: ${response.status}`);
      }

      const data = await response.json();
      const detectedLang = data.choices[0].message.content.trim();
      
      // 标准化语言名称
      const langMap = {
        '中文': '中文',
        '英文': '英文',
        '英语': '英文',
        '日文': '日文',
        '日语': '日文',
        '韩文': '韩文',
        '韩语': '韩文',
        '法文': '法文',
        '法语': '法文',
        '德文': '德文',
        '德语': '德文',
        '西班牙文': '西班牙文',
        '西班牙语': '西班牙文',
        '意大利文': '意大利文',
        '意大利语': '意大利文',
        '俄文': '俄文',
        '俄语': '俄文'
      };

      return langMap[detectedLang] || detectedLang;
    } catch (error) {
      console.error('语言检测失败:', error);
      return null;
    }
  };

  // 本地语言检测函数（基于文本特征分析）
  const detectLanguageLocally = (text) => {
    if (!text || text.trim().length === 0) return null;
    
    const trimmedText = text.trim();
    const charCount = trimmedText.length;
    
    // 中文特征检测
    const chineseChars = trimmedText.match(/[\u4e00-\u9fff]/g) || [];
    const chineseRatio = chineseChars.length / charCount;
    
    // 英文特征检测
    const englishChars = trimmedText.match(/[a-zA-Z]/g) || [];
    const englishRatio = englishChars.length / charCount;
    
    // 日文特征检测（平假名、片假名、汉字）
    const japaneseChars = trimmedText.match(/[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9fff]/g) || [];
    const japaneseRatio = japaneseChars.length / charCount;
    
    // 韩文特征检测
    const koreanChars = trimmedText.match(/[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/g) || [];
    const koreanRatio = koreanChars.length / charCount;

    // 根据字符比例判断语言
    if (chineseRatio > 0.7) return '中文';
    if (englishRatio > 0.7) return '英文';
    if (japaneseRatio > 0.6) return '日文';
    if (koreanRatio > 0.6) return '韩文';
    
    // 如果无法确定，返回null（可能需要API检测）
    return null;
  };

  // 检查是否需要翻译（支持多语言混合检测）
  const checkTranslationNeeded = async () => {
    if (subtitles.length === 0) {
      return { needsTranslation: true };
    }

    // 如果已经检测到源语言信息，进行智能判断
    if (detectedSourceLang) {
      const { mainLanguage, languageCounts, languagePercentages, totalChecked, totalSubtitles, isCompleteDetection } = detectedSourceLang;
      
      // 判断是否需要翻译
      let needsTranslation = true;
      let sameLanguageCount = 0;
      
      if (mainLanguage === 'mixed') {
        // 多语言混合情况：只要检测到多语言混合，就提醒用户并拒绝翻译
        // 用户需要确认是否真的需要翻译多语言混合的字幕
        needsTranslation = false;
        // 对于字符加权统计，sameLanguageCount应该是目标语言的字符数
        sameLanguageCount = languageCounts[config.targetLang] || 0;
      } else {
        // 单一主要语言情况：如果主要语言与目标语言相同，则不需要翻译
        needsTranslation = mainLanguage !== config.targetLang;
        // 对于字符加权统计，sameLanguageCount应该是目标语言的字符数
        // 只有当不需要翻译时（语言相同），sameLanguageCount才等于目标语言的字符数
        sameLanguageCount = needsTranslation ? 0 : (languageCounts[config.targetLang] || 0);
      }
      
      // 修正百分比计算：使用字符数而非字幕条数
      const totalForPercentage = mainLanguage === 'mixed' ? 
        Object.values(languageCounts).reduce((sum, count) => sum + count, 0) : 
        (totalSubtitles || totalChecked);
      
      const sameLanguagePercentage = totalForPercentage > 0 ? 
        (sameLanguageCount / totalForPercentage * 100) : 0;
      
      return {
        needsTranslation,
        sameLanguageCount,
        totalChecked: totalSubtitles || totalChecked,
        sameLanguagePercentage: sameLanguagePercentage,
        detectedSourceLang,
        languageCounts,
        languagePercentages,
        isCompleteDetection
      };
    }

    // 如果没有预先检测，进行快速检测
    let sameLanguageCount = 0;
    let totalChecked = 0;
    const maxSamples = Math.min(10, subtitles.length);
    
    for (let i = 0; i < maxSamples; i++) {
      const subtitle = subtitles[i];
      if (subtitle.text && subtitle.text.trim().length > 3) {
        const localLang = detectLanguageLocally(subtitle.text);
        if (localLang && localLang === config.targetLang) {
          sameLanguageCount++;
        }
        totalChecked++;
      }
    }

    const needsTranslation = totalChecked === 0 || (sameLanguageCount / totalChecked) < 0.8;
    return {
      needsTranslation,
      sameLanguageCount,
      totalChecked,
      sameLanguagePercentage: totalChecked > 0 ? (sameLanguageCount / totalChecked * 100) : 0,
      detectedSourceLang
    };
  };

  // 开始翻译（浏览器直接请求API）
  // 使用更简单的状态管理，避免复杂的ref操作
  const handleTranslate = async () => {
    if (subtitles.length === 0) {
      showAlertDialog('请先上传字幕文件', 'error')
      return
    }

    if (!config.apiKey) {
      showAlertDialog('请先配置API密钥', 'error')
      return
    }

    // 先检查是否需要翻译（语言检测）
    const detectionResult = await checkTranslationNeeded();
    if (!detectionResult.needsTranslation) {
      // 检测到原文与目标语言一致，弹窗显示详细统计信息
      let message = `检测到原文语言已经是${config.targetLang}，无需翻译。
`;
      
      if (detectionResult.detectedSourceLang) {
        const { mainLanguage, languagePercentages, totalChecked, isCompleteDetection } = detectionResult.detectedSourceLang;
        
        // 显示检测方法
        message += `检测方式: ${isCompleteDetection ? '完整文件检测' : '抽样检测'}
`;
        message += `检测字幕: ${totalChecked} 条
`;
        
        if (mainLanguage === 'mixed') {
          // 多语言混合情况：提醒用户并拒绝翻译
          message += `⚠️ 检测到文件包含多语言混合
`;
          message += `系统已拒绝翻译
`;
          message += `语言分布统计：
`;
          
          // 显示各种语言的比例（按比例排序）
          const sortedLanguages = Object.entries(languagePercentages)
            .sort((a, b) => b[1] - a[1]);
          
          for (const [lang, percentage] of sortedLanguages) {
            message += `  ${lang}: ${percentage}%
`;
          }
        } else {
          // 单一语言情况
          message += `文件源语言: ${mainLanguage}
`;
          // 不再显示相同语言字符数/条数信息
        }
      } else {
        message += `检测字幕: ${detectionResult.totalChecked} 条`;
      }
      
      showAlertDialog(message, 'info');
      
      if (detectionResult.detectedSourceLang?.mainLanguage === 'mixed') {
        addLog('翻译已拒绝', 'warning', `检测到多语言混合字幕，系统已拒绝翻译`);
      } else {
        addLog('翻译已取消', 'info', `原文语言与目标语言${config.targetLang}相同`);
      }
      return;
    }

    // 语言不一致，开始翻译
    setTranslationStatus('translating')
    setTotalCount(subtitles.length)
    setTranslatedCount(0)
    setTranslationLogs([])
    addLog('开始翻译字幕文件', 'info', `共 ${subtitles.length} 条字幕`)
    
    // 设置页面离开警告
    setShowPageLeaveWarning(true)

    // 直接执行翻译

    // 检查是否启用了多线程模式
    const multithreadEnabled = localStorage.getItem('multithreadEnabled') === 'true'
    const maxThreads = parseInt(localStorage.getItem('maxThreads') || '3')
    const requestInterval = parseInt(localStorage.getItem('requestInterval') || '500')

    if (multithreadEnabled) {
      // 多线程翻译模式
      setMultithreadMode(true)
      setMaxThreads(maxThreads)
  }

  // 单线程翻译（修复进度计数问题）

    proceedWithTranslation();
  };

  // 实际的翻译执行逻辑
  const proceedWithTranslation = async () => {
    // 检查是否启用了多线程模式
    const multithreadEnabled = localStorage.getItem('multithreadEnabled') === 'true'
    const maxThreads = parseInt(localStorage.getItem('maxThreads') || '3')
    const requestInterval = parseInt(localStorage.getItem('requestInterval') || '500')

    if (multithreadEnabled) {
      // 多线程翻译模式
      setMultithreadMode(true)
      setMaxThreads(maxThreads)
      await handleTranslateMultithread(maxThreads, requestInterval)
      setMultithreadMode(false)
    } else {
      // 单线程翻译模式（原有逻辑）
      setMultithreadMode(false)
      await handleTranslateSingleThread()
    }
  };



  // 单线程翻译（修复进度计数问题）
  const handleTranslateSingleThread = async () => {
    // 重置翻译状态
    setTranslationStatus('translating')
    setTotalCount(subtitles.length)
    setTranslatedCount(0)
    setTranslationLogs([])
    
    addLog('开始翻译字幕文件（单线程模式）', 'info', `共 ${subtitles.length} 条字幕`)

    try {
      let successfullyTranslated = 0;
      
      // 简单的逐条翻译
      for (let i = 0; i < subtitles.length; i++) {
        const subtitle = subtitles[i]
        
        // 更新进度（只显示当前处理到第几条，不增加成功计数）
        setCurrentTranslating(subtitle)
        addLog(`正在翻译第 ${i + 1}/${subtitles.length} 条字幕`, 'info', subtitle.text)

        try {
          const translatedText = await translateTextDirectly(subtitle.text, config, 3)
          
          // 使用函数式更新确保状态正确
          setSubtitles(prevSubtitles => {
            const newSubtitles = [...prevSubtitles]
            newSubtitles[i] = { ...newSubtitles[i], translatedText }
            return newSubtitles
          })
          
          successfullyTranslated++;
          setTranslatedCount(successfullyTranslated)
          addLog(`第 ${i + 1} 条字幕翻译完成`, 'success', translatedText)
          
          // 添加请求间隔，避免触发API限制（1秒间隔）
          await new Promise(resolve => setTimeout(resolve, 1000))
        } catch (error) {
          const errorText = `翻译错误: ${error.message}`
          
          // 使用函数式更新确保状态正确
          setSubtitles(prevSubtitles => {
            const newSubtitles = [...prevSubtitles]
            newSubtitles[i] = { ...newSubtitles[i], translatedText: errorText }
            return newSubtitles
          })
          
          // 错误情况下也增加成功计数（表示已处理），但标记为已处理
          successfullyTranslated++;
          setTranslatedCount(successfullyTranslated)
          addLog(`第 ${i + 1} 条字幕翻译失败`, 'error', error.message)
          
          // 错误时也添加间隔，但确保循环继续
          await new Promise(resolve => setTimeout(resolve, 1000))
        }
      }

      setTranslationStatus('completed')
      setShowPageLeaveWarning(false) // 清除页面离开警告
      
      // 最终检查：确保所有字幕都被处理（使用与PreviewModal一致的筛选逻辑）
      const untranslatedSubtitles = subtitles.filter(sub => 
        !sub.translatedText || !sub.translatedText.trim() || (sub.translatedText && sub.translatedText.startsWith('翻译错误:'))
      )
      
      if (untranslatedSubtitles.length > 0) {
        const untranslatedCount = untranslatedSubtitles.length
        const successfullyTranslatedCount = subtitles.length - untranslatedCount
        
        addLog('检测到未翻译字幕，显示编辑弹窗', 'info', `${untranslatedCount} 条字幕需要处理`)
        
        // 直接显示字幕编辑弹窗并自动筛选到未翻译内容
        setPreviewModalFilter('untranslated')
        setShowPreviewModal(true)
        
        // 如果有未翻译的字幕，显示不同的成功消息
        addLog('翻译完成', 'success', `成功处理 ${subtitles.length} 条字幕，其中 ${successfullyTranslatedCount} 条翻译成功，${untranslatedCount} 条需要手动处理`)
        showAlertDialog('翻译完成，检测到未翻译、翻译失败字幕，请手动编辑。', 'success')
      } else {
        // 所有字幕都成功翻译
        addLog('翻译完成', 'success', `成功处理 ${subtitles.length} 条字幕，所有字幕翻译成功`)
        showAlertDialog('翻译完成！所有字幕已成功翻译。请务必手动检查是否存在错误再下载。', 'success')
      }
      
    } catch (error) {
      setTranslationStatus('idle');
      setShowPageLeaveWarning(false) // 清除页面离开警告
      console.error('批量翻译过程出错:', error);
      addLog('翻译过程出错', 'error', error.message || '未知错误');
      showAlertDialog(`翻译出错: ${error.message || '未知错误'}`, 'error');
    }
  };

  // 多线程翻译（修复版，解决计数超过总数的问题）
  const handleTranslateMultithread = async (threadCount, requestInterval) => {
    // 重置翻译状态
    setTranslationStatus('translating')
    setTotalCount(subtitles.length)
    setTranslatedCount(0)
    setTranslationLogs([])
    
    addLog('开始翻译字幕文件（多线程模式）', 'info', 
      `共 ${subtitles.length} 条字幕，最大线程数: ${maxThreads}，请求间隔: ${requestInterval}ms`)

    try {
      // 使用原子操作的索引计数器
      const indexRef = { current: 0 };
      const processedRef = { current: 0 }; // 原子处理计数

      // 处理单个字幕项
      const processItem = async () => {
        while (true) {
          // 实时检查多线程开关状态，如果用户手动关闭了多线程，则停止处理
          const currentMultithreadEnabled = localStorage.getItem('multithreadEnabled') === 'true'
          if (!currentMultithreadEnabled) {
            addLog('用户已关闭多线程模式，停止多线程翻译', 'info')
            break
          }
          
          // 原子获取下一个索引
          const currentIndex = indexRef.current;
          if (currentIndex >= subtitles.length) break;
          
          // 原子递增索引
          indexRef.current = currentIndex + 1;
          
          const subtitle = subtitles[currentIndex];
          try {
            setCurrentTranslating(subtitle);
            addLog(`正在翻译第 ${currentIndex + 1}/${subtitles.length} 条字幕`, 'info', subtitle.text);
            
            const translatedText = await translateTextDirectly(subtitle.text, config, 3);
            
            // 更新UI状态
            setSubtitles(prevSubtitles => {
              const newSubtitles = [...prevSubtitles];
              newSubtitles[currentIndex] = { ...newSubtitles[currentIndex], translatedText };
              return newSubtitles;
            });
            addLog(`第 ${currentIndex + 1} 条字幕翻译完成`, 'success', translatedText);
            
          } catch (error) {
            const errorText = `翻译错误: ${error.message}`;
            
            setSubtitles(prevSubtitles => {
              const newSubtitles = [...prevSubtitles];
              newSubtitles[currentIndex] = { ...newSubtitles[currentIndex], translatedText: errorText };
              return newSubtitles;
            });
            addLog(`第 ${currentIndex + 1} 条字幕翻译失败`, 'error', error.message);
          }
          
          // 原子更新进度计数，确保不会超过总数
          setTranslatedCount(prev => {
            const newCount = Math.min(prev + 1, subtitles.length);
            processedRef.current = newCount;
            return newCount;
          });
          
          // 添加请求间隔
          await new Promise(resolve => setTimeout(resolve, requestInterval));
        }
      }
      
      // 创建工作线程
      const workers = Array(Math.min(maxThreads, subtitles.length)).fill().map(() => processItem());
      
      await Promise.all(workers);
      
      // 最终检查
      if (processedRef.current < subtitles.length) {
        addLog('警告：可能有些字幕未被处理', 'warning', `实际处理了 ${processedRef.current}/${subtitles.length} 条字幕`);
      }
      
      setTranslationStatus('completed');
      setShowPageLeaveWarning(false) // 清除页面离开警告
      
      // 最终检查：确保所有字幕都被处理（使用与PreviewModal一致的筛选逻辑）
      const untranslatedSubtitles = subtitles.filter(sub => 
        !sub.translatedText || !sub.translatedText.trim() || (sub.translatedText && sub.translatedText.startsWith('翻译错误:'))
      );
      
      if (untranslatedSubtitles.length > 0) {
        const untranslatedCount = untranslatedSubtitles.length;
        const successfullyTranslatedCount = subtitles.length - untranslatedCount;
        
        addLog('检测到未翻译字幕，显示编辑弹窗', 'info', `${untranslatedCount} 条字幕需要处理`);
        
        // 直接显示字幕编辑弹窗并自动筛选到未翻译内容
        setPreviewModalFilter('untranslated');
        setShowPreviewModal(true);
        
        // 如果有未翻译的字幕，显示不同的成功消息
        addLog('多线程翻译完成', 'success', `成功处理 ${subtitles.length} 条字幕，其中 ${successfullyTranslatedCount} 条翻译成功，${untranslatedCount} 条需要手动处理`);
        showAlertDialog('翻译完成，检测到未翻译、翻译失败字幕，请手动编辑。', 'success');
      } else {
        // 所有字幕都成功翻译
        addLog('多线程翻译完成', 'success', `成功处理 ${subtitles.length} 条字幕，所有字幕翻译成功`);
        showAlertDialog('翻译完成！所有字幕已成功翻译。请务必手动检查是否存在错误再下载。', 'success');
      }
      
    } catch (error) {
      setTranslationStatus('idle');
      setShowPageLeaveWarning(false) // 清除页面离开警告
      addLog('多线程翻译过程出错', 'error', error.message);
      showAlertDialog(`多线程翻译出错: ${error.message}`, 'error');
    }
  }



  // 带延迟的翻译函数（修复版，不直接设置进度计数）
  const translateWithDelay = async (subtitle, index, delay) => {
    // 添加随机延迟以避免同时发起大量请求
    const randomDelay = Math.random() * delay
    await new Promise(resolve => setTimeout(resolve, randomDelay))
    
    setCurrentTranslating(subtitle)
    addLog(`正在翻译第 ${index + 1}/${subtitles.length} 条字幕`, 'info', subtitle.text)
    
    try {
      const translatedText = await translateTextDirectly(subtitle.text, config, 3)
      return { translatedText }
    } catch (error) {
      throw error
    }
  }



  // 获取可用的API密钥（支持多密钥轮询和开关控制）
  const getAvailableApiKeys = () => {
    try {
      const savedKeys = localStorage.getItem('apiKeys')
      const rotationEnabled = localStorage.getItem('apiKeyRotationEnabled') !== 'false' // 默认启用
      
      // 检查是否启用了多线程模式
      const multithreadEnabled = localStorage.getItem('multithreadEnabled') === 'true'
      
      if (savedKeys) {
        const keys = JSON.parse(savedKeys)
        // 优先选择有效的密钥，如果没有有效密钥则使用所有密钥
        const validKeys = keys.filter(key => key.status === 'valid')
        const availableKeys = validKeys.length > 0 ? validKeys : keys
        
        // 如果轮询关闭，只返回第一个密钥
        if (!rotationEnabled && availableKeys.length > 0) {
          return [availableKeys[0]]
        }
        
        // 如果启用了多线程模式，确保包含配置中的API密钥作为基础密钥
        if (multithreadEnabled && config.apiKey) {
          // 检查配置的API密钥是否已经在多密钥列表中
          const configKeyExists = availableKeys.some(key => key.key === config.apiKey)
          if (!configKeyExists) {
            // 将配置的API密钥添加到多密钥列表的开头
            return [{ key: config.apiKey, name: '配置密钥' }, ...availableKeys]
          }
        }
        
        // 单线程模式但开启了密钥轮询：使用多密钥列表
        if (!multithreadEnabled && rotationEnabled) {
          return availableKeys
        }
        
        return availableKeys
      }
      
      // 如果没有配置多密钥，但开启了密钥轮询且是多线程模式
      if (multithreadEnabled && rotationEnabled && config.apiKey) {
        return [{ key: config.apiKey, name: '配置密钥' }]
      }
      
    } catch (error) {
      console.error('获取API密钥失败:', error)
    }
    
    // 默认情况：使用配置中的API密钥
    return config.apiKey ? [{ key: config.apiKey, name: '默认密钥' }] : []
  }

  // 获取下一个轮询的API密钥（线程安全）
  const getNextApiKey = () => {
    const availableKeys = getAvailableApiKeys()
    if (availableKeys.length === 0) {
      return null
    }
    
    // 使用原子操作获取下一个索引
    const currentIndex = keyIndexRef.current
    keyIndexRef.current = (keyIndexRef.current + 1) % availableKeys.length
    return availableKeys[currentIndex]
  }

  // 浏览器直接调用AI API翻译文本（带重试机制和多密钥支持）
  const translateTextDirectly = async (text, config, maxRetries = 3) => {
    const { engine, baseURL, model, targetLang } = config
    const availableKeys = getAvailableApiKeys()
    
    if (availableKeys.length === 0) {
      throw new Error('没有可用的API密钥，请先配置API密钥')
    }
    
    const payload = {
      model: model === 'custom' ? config.customModel : model,
      messages: [
        { 
          role: 'system', 
          content: `你是一个专业的翻译助手，请将用户提供的文本翻译成${targetLang}，只返回翻译后的内容，不要添加任何解释或额外信息。` 
        },
        { role: 'user', content: text }
      ]
    }

    const url = baseURL ? `${baseURL.replace(/\/+$/, '')}/v1/chat/completions` : 
      'https://api.deepseek.com/v1/chat/completions'

    let retries = 0
    let lastError = null
    let keyIndex = 0

    while (retries <= maxRetries) {
      try {
        // 检查是否所有密钥都已尝试过
        if (keyIndex >= availableKeys.length * 2) {
          throw new Error('所有API密钥均失败，请检查密钥有效性')
        }
        
        // 轮询选择API密钥 - 使用全局轮询索引
        const currentKey = getNextApiKey() || availableKeys[keyIndex % availableKeys.length]
        const authHeader = `Bearer ${currentKey.key}`
        
        // 记录使用的密钥信息
        if (retries === 0) {
          addLog(`使用密钥: ${currentKey.name}`, 'info')
        }
        
        // 设置请求超时（10秒）
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 10000)
        
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': authHeader
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        })

        clearTimeout(timeoutId)

        if (!response.ok) {
          const status = response.status
          
          // 处理密钥相关的错误（401, 403）- 切换到下一个密钥
          if (status === 401 || status === 403) {
            addLog(`密钥 "${currentKey.name}" 授权失败，尝试下一个密钥`, 'warning')
            keyIndex++ // 切换到下一个密钥
            continue
          }
          
          // 处理其他的HTTP错误状态码
          switch (status) {
            case 204: // API频率限制
              retries++
              addLog(`API请求频率限制，等待后重试 (${retries}/${maxRetries})`, 'warning')
              await new Promise(resolve => setTimeout(resolve, 2000 * retries))
              continue
              
            case 404: // 未找到
              throw new Error('API端点不存在，请检查API地址')
              
            case 429: // 请求过多
              retries++
              addLog(`请求频率过高，等待后重试 (${retries}/${maxRetries})`, 'warning')
              await new Promise(resolve => setTimeout(resolve, 3000 * retries))
              continue
              
            case 500: // 服务器内部错误
            case 502: // 网关错误
            case 503: // 服务不可用
            case 504: // 网关超时
              retries++
              addLog(`服务器暂时不可用，等待后重试 (${retries}/${maxRetries})`, 'warning')
              await new Promise(resolve => setTimeout(resolve, 1000 * retries))
              continue
              
            default:
              const errorData = await response.json().catch(() => ({}))
              const errorMessage = errorData.error?.message || 
                                 errorData.message || 
                                 `API错误: ${response.status} ${response.statusText}`
              throw new Error(errorMessage)
          }
        }

        const data = await response.json()
        return data.choices[0].message.content

      } catch (error) {
        lastError = error
        
        // 检测特定的错误类型并提供更友好的错误信息
        let errorMessage = error.message
        let errorType = 'warning'
        
        if (error.name === 'AbortError') {
          errorMessage = '请求超时，请检查网络连接或API服务状态'
          errorType = 'error'
        } else if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
          errorMessage = '网络连接失败，请检查网络连接'
          errorType = 'error'
        } else if (error.message.includes('Unexpected token') || error.message.includes('JSON')) {
          errorMessage = 'API返回格式错误，请检查API地址和密钥配置'
          errorType = 'error'
        }
        
        if (retries < maxRetries) {
          retries++
          addLog(`翻译出错 (${errorMessage})，等待后重试 (${retries}/${maxRetries})`, errorType, error.message)
          await new Promise(resolve => setTimeout(resolve, 1000 * retries))
        } else {
          // 最终失败时抛出更明确的错误信息
          throw new Error(errorMessage)
        }
      }
    }

    throw lastError
  }

  // 显示翻译日志
  const handleShowTranslationLog = () => {
    setShowTranslationLog(true)
  }




  // 处理不再显示费用警告
  const handleDontShowCostWarning = () => {
    localStorage.setItem('dontShowCostWarning', 'true')
  }

  // 关闭费用警告弹窗
  const handleCloseCostWarning = () => {
    setShowCostWarning(false)
  }

  // 下载警告弹窗状态
  const [showDownloadWarning, setShowDownloadWarning] = useState(false)
  const [downloadWarningMessage, setDownloadWarningMessage] = useState('')
  const [downloadWarningType, setDownloadWarningType] = useState('info') // info, confirm
  const [downloadWarningCallback, setDownloadWarningCallback] = useState(null)

  // 通用提示弹窗状态
  const [showAlert, setShowAlert] = useState(false)
  const [alertMessage, setAlertMessage] = useState('')
  const [alertType, setAlertType] = useState('info') // info, error, success
  const [alertCallback, setAlertCallback] = useState(null)

  // 确认弹窗状态
  const [showConfirm, setShowConfirm] = useState(false)
  const [confirmMessage, setConfirmMessage] = useState('')
  const [confirmCallback, setConfirmCallback] = useState(null)
  
  // 显示下载警告弹窗
  const handleShowDownloadWarning = (message, type = 'info', callback = null) => {
    // 避免在严格模式下重复设置
    setDownloadWarningMessage(message)
    setDownloadWarningType(type)
    setDownloadWarningCallback(() => callback) // 使用函数形式避免重复执行
    setShowDownloadWarning(true)
  }

  // 处理下载警告确认
  const handleDownloadConfirm = () => {
    setShowDownloadWarning(false)
    if (downloadWarningCallback) {
      console.log('执行下载确认回调')
      downloadWarningCallback()
      setDownloadWarningCallback(null) // 执行后清除回调
    } else {
      console.log('没有设置下载确认回调')
    }
  }

  // 处理下载警告取消
  const handleDownloadCancel = () => {
    setShowDownloadWarning(false)
    setDownloadWarningCallback(null)
  }

  // 显示通用提示弹窗
  const showAlertDialog = (message, type = 'info', callback = null) => {
    setAlertMessage(message)
    setAlertType(type)
    setAlertCallback(callback)
    setShowAlert(true)
  }

  // 处理通用提示弹窗关闭
  const handleAlertClose = () => {
    setShowAlert(false)
    if (alertCallback) {
      alertCallback()
    }
  }

  // 显示确认弹窗
  const showConfirmDialog = (message, callback) => {
    // 立即设置状态显示确认对话框
    setConfirmMessage(message)
    setConfirmCallback(() => callback)
    setShowConfirm(true)
  }

  // 处理确认弹窗确认
  const handleConfirm = () => {
    setShowConfirm(false)
    if (confirmCallback) {
      confirmCallback()
    }
  }

  // 处理确认弹窗取消
  const handleConfirmCancel = () => {
    setShowConfirm(false)
  }

  // 自动重新翻译未翻译的字幕
  const retryUntranslatedSubtitles = async (untranslatedSubtitles) => {
    if (!untranslatedSubtitles || untranslatedSubtitles.length === 0) {
      return
    }

    addLog('开始自动翻译未翻译的字幕', 'info', `共 ${untranslatedSubtitles.length} 条需要翻译`)
    
    // 直接处理传入的未翻译字幕数组
    for (let i = 0; i < untranslatedSubtitles.length; i++) {
      const subtitle = untranslatedSubtitles[i]
      
      try {
        setCurrentTranslating(subtitle)
        addLog(`翻译第 ${i + 1}/${untranslatedSubtitles.length} 条未翻译字幕`, 'info', subtitle.text)
        
        const translatedText = await translateTextDirectly(subtitle.text, config, 2)
        
        // 更新字幕文本 - 使用索引精确匹配
        setSubtitles(prevSubtitles => {
          return prevSubtitles.map(sub => 
            sub.index === subtitle.index
              ? { ...sub, translatedText }
              : sub
          )
        })
        
        addLog(`第 ${i + 1} 条未翻译字幕翻译成功`, 'success', translatedText)
        
        // 添加请求间隔，避免触发API限制
        await new Promise(resolve => setTimeout(resolve, 800))
        
      } catch (error) {
        const errorText = `翻译错误: ${error.message}`
        
        // 更新字幕文本 - 使用索引精确匹配
        setSubtitles(prevSubtitles => {
          return prevSubtitles.map(sub => 
            sub.index === subtitle.index
              ? { ...sub, translatedText: errorText }
              : sub
          )
        })
        
        addLog(`第 ${i + 1} 条未翻译字幕翻译失败`, 'error', error.message)
        
        // 错误时也添加间隔
        await new Promise(resolve => setTimeout(resolve, 800))
      }
    }
    
    addLog('自动翻译完成', 'info', `已完成 ${untranslatedSubtitles.length} 条未翻译字幕的翻译`)
  }

  // 一键翻译所有未翻译字幕（支持多线程模式）
  const handleTranslateAllUntranslated = async () => {
    // 重置翻译计数为0，确保每次从0开始计数
    setTranslatedCount(0)
    
    // 筛选出未翻译的字幕（使用与PreviewModal相同的筛选逻辑）
    const untranslatedSubtitles = subtitles.filter(sub => 
      !sub.translatedText || !sub.translatedText.trim() || (sub.translatedText && sub.translatedText.startsWith('翻译错误:'))
    )
    
    if (untranslatedSubtitles.length === 0) {
      addLog('没有需要翻译的未翻译字幕', 'info')
      return
    }

    // 检查是否启用了多线程模式
    const multithreadEnabled = localStorage.getItem('multithreadEnabled') === 'true'
    const maxThreads = parseInt(localStorage.getItem('maxThreads') || '3')
    const requestInterval = parseInt(localStorage.getItem('requestInterval') || '500')

    addLog('开始一键翻译未翻译字幕', 'info', 
      `共 ${untranslatedSubtitles.length} 条需要翻译，模式: ${multithreadEnabled ? '多线程' : '单线程'}`)

    // 设置翻译状态和页面离开警告
    setTranslationStatus('translating')
    setTotalCount(untranslatedSubtitles.length)
    setTranslatedCount(0)
    setTranslationLogs([])
    setShowPageLeaveWarning(true)

    if (multithreadEnabled) {
      // 多线程模式
      setMultithreadMode(true)
      setMaxThreads(maxThreads)
      
      try {
        // 使用原子操作的索引计数器
        const indexRef = { current: 0 };
        const processedRef = { current: 0 }; // 原子处理计数

        // 处理单个字幕项
        const processItem = async () => {
          while (true) {
            // 实时检查多线程开关状态，如果用户手动关闭了多线程，则停止处理
            const currentMultithreadEnabled = localStorage.getItem('multithreadEnabled') === 'true'
            if (!currentMultithreadEnabled) {
              addLog('用户已关闭多线程模式，停止多线程翻译', 'info')
              break
            }
            
            // 原子获取下一个索引
            const currentIndex = indexRef.current;
            if (currentIndex >= untranslatedSubtitles.length) break;
            
            // 原子递增索引
            indexRef.current = currentIndex + 1;
            
            const subtitle = untranslatedSubtitles[currentIndex];
            try {
              setCurrentTranslating(subtitle);
              addLog(`翻译第 ${currentIndex + 1}/${untranslatedSubtitles.length} 条未翻译字幕`, 'info', subtitle.text);
              
              const translatedText = await translateTextDirectly(subtitle.text, config, 2);
              
              // 更新字幕文本 - 使用索引精确匹配
              setSubtitles(prevSubtitles => {
                return prevSubtitles.map(sub => 
                  sub.index === subtitle.index
                    ? { ...sub, translatedText }
                    : sub
                );
              });
              
              addLog(`第 ${currentIndex + 1} 条未翻译字幕翻译成功`, 'success', translatedText);
              
            } catch (error) {
              const errorText = `翻译错误: ${error.message}`;
              
              setSubtitles(prevSubtitles => {
                return prevSubtitles.map(sub => 
                  sub.index === subtitle.index
                    ? { ...sub, translatedText: errorText }
                    : sub
                );
              });
              
              addLog(`第 ${currentIndex + 1} 条未翻译字幕翻译失败`, 'error', error.message);
            }
            
            // 原子更新进度计数，确保不会超过总数
            setTranslatedCount(prev => {
              const newCount = Math.min(prev + 1, untranslatedSubtitles.length);
              processedRef.current = newCount;
              return newCount;
            });
            
            // 添加请求间隔
            await new Promise(resolve => setTimeout(resolve, requestInterval));
          }
        }

        // 创建工作线程
        const workers = Array(Math.min(maxThreads, untranslatedSubtitles.length)).fill().map(() => processItem());

        await Promise.all(workers);
        
      } catch (error) {
        setTranslationStatus('idle')
        setShowPageLeaveWarning(false) // 清除页面离开警告
        addLog('多线程一键翻译过程出错', 'error', error.message)
      } finally {
        setMultithreadMode(false)
      }
    } else {
      // 单线程模式 - 调用现有的重试翻译函数
      await retryUntranslatedSubtitles(untranslatedSubtitles)
    }
    
    // 最终检查：确保所有字幕都被处理（使用与PreviewModal一致的筛选逻辑）
    const remainingUntranslatedSubtitles = subtitles.filter(sub => 
      !sub.translatedText || !sub.translatedText.trim() || (sub.translatedText && sub.translatedText.startsWith('翻译错误:'))
    )
    
    if (remainingUntranslatedSubtitles.length > 0) {
      const remainingCount = remainingUntranslatedSubtitles.length
      
      const successCount = untranslatedSubtitles.length - remainingCount
      addLog('一键翻译完成', 'success', `已完成 ${untranslatedSubtitles.length} 条字幕的翻译，其中 ${successCount} 条成功，${remainingCount} 条需要手动处理`)
      
      // 自动打开编辑弹窗
      setPreviewModalFilter('untranslated')
      setShowPreviewModal(true)
      showAlertDialog('一键翻译完成！请务必手动检查是否存在错误再下载', 'success')
    } else {
      // 所有字幕都成功翻译
      addLog('一键翻译完成', 'success', `已完成 ${untranslatedSubtitles.length} 条字幕的翻译，所有字幕翻译成功`)
      showAlertDialog('一键翻译完成！所有字幕已成功翻译。请务必手动检查是否存在错误再下载。', 'success')
    }
    
    // 设置翻译完成状态并清除页面离开警告
    setTranslationStatus('completed')
    setShowPageLeaveWarning(false)
  }

  // 如果是介绍页面，直接返回介绍组件
  if (location.hash === '#introduction' || location.pathname === '/introduction') {
    return <Introduction />;
  }

  return (
    <div className="container">
      <SEO 
        title={location.pathname === '/documentation' 
          ? "项目文档 - 字幕AI翻译工具" 
          : "字幕AI翻译工具 - 智能字幕翻译解决方案"}
        description={location.pathname === '/documentation'
          ? "完整的字幕AI翻译工具使用文档，包含功能特性、使用指南、技术架构、隐私安全等信息。"
          : "专业的网页版字幕翻译工具，支持DeepSeek等多AI引擎，提供SRT字幕文件解析、智能翻译、双语输出等功能。免费在线使用，无需安装。"}
        keywords={location.pathname === '/documentation'
          ? "字幕翻译文档,SRT翻译指南,AI翻译使用说明,字幕工具教程"
          : "字幕翻译,SRT翻译,AI翻译,DeepSeek,双语字幕,字幕工具,在线翻译,字幕文件处理"}
        canonical="https://your-domain.com"
      />
      <Header />

      <div className="grid">
        <div className="card">
          <FileUpload onFileUpload={handleFileUpload} onShowAlert={showAlertDialog} translationStatus={translationStatus} />
          <ConfigPanel config={config} onConfigChange={handleConfigChange} onShowAlert={showAlertDialog} onShowConfirm={showConfirmDialog} translationStatus={translationStatus} />
        </div>

        <div className="card">
          <SubtitlePreview 
            subtitles={subtitles} 
            onOpenPreview={openPreviewModal}
            translationStatus={translationStatus}
          />
          <OutputOptions 
            outputMode={outputMode} 
            onOutputModeChange={setOutputMode}
            onTranslate={handleTranslate}
            onDownload={handleDownload}
            hasSubtitles={subtitles.length > 0}
            translationStatus={translationStatus}
            currentTranslating={currentTranslating}
            translatedCount={translatedCount}
            totalCount={totalCount}
            onShowTranslationLog={handleShowTranslationLog}
            subtitles={subtitles}
            onShowDownloadWarning={handleShowDownloadWarning}
            translationLogs={translationLogs}
            multithreadMode={multithreadMode}
            maxThreads={maxThreads}
          />
        </div>
      </div>

      <PreviewModal
        show={showPreviewModal}
        onClose={closePreviewModal}
        subtitles={subtitles}
        currentPage={currentPage}
        onNextPage={nextPage}
        onPrevPage={prevPage}
        onJumpToPage={jumpToPage}
        onUpdateSubtitle={updateSubtitleText}
        onTranslateSingle={translateSingle}
        initialFilter={previewModalFilter}
        onTranslateAllUntranslated={handleTranslateAllUntranslated}
        translatedCount={translatedCount}
      />

      <TranslationLog
        logs={translationLogs}
        isOpen={showTranslationLog}
        onClose={() => setShowTranslationLog(false)}
      />

      <CostWarningModal
        isOpen={showCostWarning}
        onClose={handleCloseCostWarning}
        onDontShowAgain={handleDontShowCostWarning}
      />





      {/* 下载警告弹窗 */}
      {showDownloadWarning && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{
            backgroundColor: 'white',
            padding: '20px',
            maxWidth: '400px',
            width: '90%',
            borderRadius: '8px',
            textAlign: 'center'
          }}>
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 15px 0', color: '#1e293b', fontSize: '1.1rem' }}>
                下载提示
              </h3>
              <p style={{ margin: 0, color: '#64748b', fontSize: '14px', lineHeight: '1.5' }}>
                {downloadWarningMessage}
              </p>
            </div>
            
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              {downloadWarningType === 'confirm' ? (
                <>
                  <button 
                    type="button"
                    onClick={handleDownloadCancel}
                    style={{
                      padding: '8px 16px',
                      backgroundColor: '#f3f4f6',
                      border: '1px solid #d1d5db',
                      borderRadius: '4px',
                      color: '#374151',
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    取消
                  </button>
                  <button 
                    type="button"
                    onClick={handleDownloadConfirm}
                    style={{
                      padding: '8px 16px',
                      backgroundColor: '#3b82f6',
                      border: 'none',
                      borderRadius: '4px',
                      color: 'white',
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    确认下载
                  </button>
                </>
              ) : (
                <button 
                  type="button"
                  onClick={handleDownloadCancel}
                  style={{
                    padding: '8px 24px',
                    backgroundColor: '#3b82f6',
                    border: 'none',
                    borderRadius: '4px',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  确定
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 通用提示弹窗 */}
      {showAlert && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{
            backgroundColor: 'white',
            padding: '20px',
            maxWidth: '400px',
            width: '90%',
            borderRadius: '8px',
            textAlign: 'center'
          }}>
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 15px 0', color: '#1e293b', fontSize: '1.1rem' }}>
                {alertType === 'error' ? '错误' : alertType === 'success' ? '成功' : '提示'}
              </h3>
              <p style={{ margin: 0, color: '#64748b', fontSize: '14px', lineHeight: '1.5' }}>
                {alertMessage}
              </p>
            </div>
            
            <button 
              type="button"
              onClick={handleAlertClose}
              style={{
                padding: '8px 24px',
                backgroundColor: alertType === 'error' ? '#ef4444' : alertType === 'success' ? '#10b981' : '#3b82f6',
                border: 'none',
                borderRadius: '4px',
                color: 'white',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              确定
            </button>
          </div>
        </div>
      )}

      {/* 确认弹窗 */}
      {showConfirm && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{
            backgroundColor: 'white',
            padding: '20px',
            maxWidth: '400px',
            width: '90%',
            borderRadius: '8px',
            textAlign: 'center'
          }}>
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 15px 0', color: '#1e293b', fontSize: '1.1rem' }}>
                确认
              </h3>
              <p style={{ margin: 0, color: '#64748b', fontSize: '14px', lineHeight: '1.5' }}>
                {confirmMessage}
              </p>
            </div>
            
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button 
                type="button"
                onClick={handleConfirmCancel}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#f3f4f6',
                  border: '1px solid #d1d5db',
                  borderRadius: '4px',
                  color: '#374151',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                取消
              </button>
              <button 
                type="button"
                onClick={handleConfirm}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#3b82f6',
                  border: 'none',
                  borderRadius: '4px',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                确认
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  )

}

function App() {
  return (
    <Router basename={process.env.NODE_ENV === 'production' ? '/' : '/'}>
      <Routes>
        <Route path="/" element={<MainApp />} />
        <Route path="/introduction" element={<Introduction />} />
        <Route path="/documentation" element={<Documentation />} />
        <Route path="*" element={<MainApp />} />
      </Routes>
    </Router>
  );
}

export default App
