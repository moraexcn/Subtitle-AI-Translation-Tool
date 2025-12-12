import React, { useState, useEffect } from 'react'

function ConfigPanel({ config, onConfigChange, onShowAlert, onShowConfirm, translationStatus }) {
  const isDisabled = translationStatus === 'translating'
  const [showConfigManager, setShowConfigManager] = useState(false)
  const [savedConfigs, setSavedConfigs] = useState([])
  const [currentConfigName, setCurrentConfigName] = useState('')
  const [activeTab, setActiveTab] = useState('import')
  const [apiKeys, setApiKeys] = useState([])
  const [newApiKey, setNewApiKey] = useState('')
  const [newApiKeyName, setNewApiKeyName] = useState('')
  const [apiKeyRotationEnabled, setApiKeyRotationEnabled] = useState(false)
  const [multithreadEnabled, setMultithreadEnabled] = useState(false)
  const [maxThreads, setMaxThreads] = useState(3)
  const [requestInterval, setRequestInterval] = useState(500)
  
  // 组件挂载时自动清除API密钥和重置轮询功能，并加载多线程配置
  useEffect(() => {
    loadApiKeys(true) // 页面加载时自动清除API密钥和重置轮询功能
    loadMultithreadConfig() // 加载多线程配置
  }, [])
  
  const engines = [
    { id: 'deepseek', name: 'DeepSeek' }
  ]

  const languages = [
    '中文', '英文', '日文', '韩文', '法文', '德文', '西班牙文', '意大利文', '俄文'
  ]

  const handleEngineChange = (engineId) => {
    onConfigChange({
      ...config,
      engine: engineId
    })
  }

  const handleInputChange = (field, value) => {
    onConfigChange({
      ...config,
      [field]: value
    })
  }

  // 加载保存的配置
  const loadSavedConfigs = () => {
    try {
      const saved = localStorage.getItem('savedConfigs')
      if (saved) {
        const configs = JSON.parse(saved)
        setSavedConfigs(configs)
      }
    } catch (error) {
      console.error('加载保存的配置失败:', error);
    }
  }

  // 保存当前配置
  const saveCurrentConfig = () => {
    if (!currentConfigName.trim()) {
      onShowAlert('请输入配置名称', 'error')
      return
    }

    try {
      // 创建完整的配置对象，包含API密钥信息
      const fullConfig = {
        ...config,
        apiKeys: apiKeys, // 包含所有API密钥
        apiKeyRotationEnabled: apiKeyRotationEnabled // 包含轮询开关状态
      }
      
      // 使用encodeURIComponent处理非ASCII字符
      const configString = JSON.stringify(fullConfig)
      const encodedData = btoa(encodeURIComponent(configString))
      
      const configToSave = {
        name: currentConfigName.trim(),
        data: encodedData,
        timestamp: Date.now()
      }

      const updatedConfigs = [...savedConfigs.filter(c => c.name !== configToSave.name), configToSave]
      setSavedConfigs(updatedConfigs)
      localStorage.setItem('savedConfigs', JSON.stringify(updatedConfigs))
      setCurrentConfigName('')
      onShowAlert('配置保存成功', 'success')
    } catch (error) {
      console.error('保存配置失败:', error);
      onShowAlert(`保存配置失败: ${error.message || '未知错误'}`, 'error');
    }
  }

  // 加载配置
  const loadConfig = (savedConfig) => {
    try {
      // 使用decodeURIComponent处理非ASCII字符
      const decodedData = decodeURIComponent(atob(savedConfig.data))
      const configData = JSON.parse(decodedData)
      
      // 恢复API密钥配置，但强制关闭轮询开关
      if (configData.apiKeys) {
        setApiKeys(configData.apiKeys)
        localStorage.setItem('apiKeys', JSON.stringify(configData.apiKeys))
      }
      
      // 强制关闭轮询开关，无论配置中是什么状态
      setApiKeyRotationEnabled(false)
      localStorage.setItem('apiKeyRotationEnabled', 'false')
      
      // 保留用户当前的多线程开关状态，不强制关闭
      // 注意：这里不再强制关闭多线程开关，保持用户的选择
      
      // 创建完整的配置对象，包含所有配置信息
      const fullConfig = {
        ...configData,
      }
      
      // 更新主配置（包含所有配置信息）
      onConfigChange(fullConfig)
      
      setShowConfigManager(false)
      onShowAlert('配置加载成功，轮询、多线程开关已默认关闭', 'success')
    } catch (error) {
      console.error('加载配置失败:', error);
      onShowAlert(`加载配置失败: ${error.message || '未知错误'}`, 'error');
    }
  }

  // 删除配置
  const deleteConfig = (configName) => {
    onShowConfirm(
      `确定要删除配置 "${configName}" 吗？`,
      () => {
        // 先计算更新后的配置
        const updatedConfigs = savedConfigs.filter(c => c.name !== configName)
        // 更新状态和localStorage
        setSavedConfigs(updatedConfigs)
        localStorage.setItem('savedConfigs', JSON.stringify(updatedConfigs))
      }
    )
  }

  // 下载配置
  const downloadConfig = (savedConfig) => {
    try {
      // 使用decodeURIComponent处理非ASCII字符
      const decodedData = decodeURIComponent(atob(savedConfig.data))
      const configData = JSON.parse(decodedData)
      const blob = new Blob([JSON.stringify(configData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${savedConfig.name}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('下载配置失败:', error);
      onShowAlert(`下载配置失败: ${error.message || '未知错误'}`, 'error');
    }
  }

  // 上传配置
  const uploadConfig = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = (e) => {
      const file = e.target.files[0]
      if (!file) return
      
      const reader = new FileReader()
      reader.onload = (event) => {
        try {
          const configData = JSON.parse(event.target.result)
          const configName = file.name.replace('.json', '')
          
          // 验证配置格式（支持新旧两种格式）
          const hasRequiredFields = 
            (configData.apiKey && configData.engine && configData.model) || // 旧格式
            (configData.apiKeys && Array.isArray(configData.apiKeys) && configData.engine && configData.model) // 新格式
            
          if (!hasRequiredFields) {
            onShowAlert('配置文件格式不正确，缺少必要的配置字段', 'error')
            return
          }
          
          // 使用encodeURIComponent处理非ASCII字符
          const configString = JSON.stringify(configData)
          const encodedData = btoa(encodeURIComponent(configString))
          
          const configToSave = {
            name: configName,
            data: encodedData,
            timestamp: Date.now()
          }

          const updatedConfigs = [...savedConfigs.filter(c => c.name !== configName), configToSave]
          setSavedConfigs(updatedConfigs)
          localStorage.setItem('savedConfigs', JSON.stringify(updatedConfigs))
          onShowAlert('配置上传成功', 'success')
        } catch (error) {
          console.error('上传配置失败:', error);
          onShowAlert(`上传配置失败: ${error.message || '配置文件格式不正确'}`, 'error');
        }
      }
      reader.readAsText(file)
    }
    input.click()
  }

  // 加载保存的API密钥和开关状态
  const loadApiKeys = (autoClear = true) => {
    try {
      // 只有在自动清除模式下才清除API密钥（普通页面刷新）
      if (autoClear) {
        localStorage.removeItem('apiKeys')
        setApiKeys([])
        // 重置轮询开关为关闭状态
        setApiKeyRotationEnabled(false)
        localStorage.setItem('apiKeyRotationEnabled', 'false')
      } else {
        // 非自动清除模式（配置加载时），从localStorage加载API密钥
        const saved = localStorage.getItem('apiKeys')
        if (saved) {
          const keys = JSON.parse(saved)
          setApiKeys(keys)
        }
      }
      
      // 加载开关状态，如果不存在则设置为关闭
      const rotationEnabled = localStorage.getItem('apiKeyRotationEnabled')
      if (rotationEnabled !== null) {
        setApiKeyRotationEnabled(rotationEnabled === 'true')
      } else {
        // 确保默认关闭
        setApiKeyRotationEnabled(false)
        localStorage.setItem('apiKeyRotationEnabled', 'false')
      }
    } catch (error) {
      console.error('加载API密钥失败:', error)
    }
  }

  // 切换API密钥轮询开关
  const toggleApiKeyRotation = () => {
    const newValue = !apiKeyRotationEnabled
    setApiKeyRotationEnabled(newValue)
    localStorage.setItem('apiKeyRotationEnabled', newValue.toString())
  }

  // 加载多线程配置
  const loadMultithreadConfig = () => {
    try {
      const savedMaxThreads = localStorage.getItem('maxThreads')
      const savedRequestInterval = localStorage.getItem('requestInterval')
      
      if (savedMaxThreads) {
        setMaxThreads(parseInt(savedMaxThreads) || 3)
      }
      if (savedRequestInterval) {
        setRequestInterval(parseInt(savedRequestInterval) || 500)
      }
      // 强制多线程开关在每次刷新页面时都重置为关闭状态
      localStorage.setItem('multithreadEnabled', 'false')
      setMultithreadEnabled(false)
    } catch (error) {
      console.error('加载多线程配置失败:', error)
    }
  }

  // 保存多线程配置
  const saveMultithreadConfig = (threads, interval) => {
    try {
      localStorage.setItem('maxThreads', threads.toString())
      localStorage.setItem('requestInterval', interval.toString())
    } catch (error) {
      console.error('保存多线程配置失败:', error)
    }
  }

  // 处理最大线程数变化
  const handleMaxThreadsChange = (value) => {
    const threads = parseInt(value)
    if (!isNaN(threads) && threads >= 1 && threads <= 5) {
      setMaxThreads(threads)
      saveMultithreadConfig(threads, requestInterval)
    }
  }

  // 处理请求间隔变化
  const handleRequestIntervalChange = (value) => {
    const interval = parseInt(value)
    if (!isNaN(interval) && interval >= 100 && interval <= 5000) {
      setRequestInterval(interval)
      saveMultithreadConfig(maxThreads, interval)
    }
  }

  // 保存API密钥
  const saveApiKeys = (keys) => {
    try {
      localStorage.setItem('apiKeys', JSON.stringify(keys))
      setApiKeys(keys)
    } catch (error) {
      console.error('保存API密钥失败:', error)
    }
  }

  // 添加API密钥
  const addApiKey = () => {
    if (!newApiKey.trim()) {
      onShowAlert('请输入API密钥', 'error')
      return
    }

    const newKey = {
      id: Date.now().toString(),
      name: newApiKeyName.trim() || `密钥_${Date.now().toString().slice(-4)}`,
      key: newApiKey.trim(),
      status: 'unknown', // unknown, valid, invalid
      lastTested: null
    }

    const updatedKeys = [...apiKeys, newKey]
    saveApiKeys(updatedKeys)
    setNewApiKey('')
    setNewApiKeyName('')
    onShowAlert('API密钥添加成功', 'success')
  }

  // 删除API密钥
  const deleteApiKey = (id) => {
    const updatedKeys = apiKeys.filter(key => key.id !== id)
    saveApiKeys(updatedKeys)
    onShowAlert('API密钥已删除', 'success')
  }

  // 一键删除所有API密钥
  // 测试单个API密钥
  const testApiKey = async (apiKey) => {
    try {
      // 使用翻译配置中的自定义API地址，如果没有设置则使用默认地址
      const baseURL = config.baseURL?.trim() || 'https://api.deepseek.com'
      const apiUrl = baseURL ? `${baseURL.replace(/\/+$/, '')}/v1/chat/completions` : 'https://api.deepseek.com/v1/chat/completions'
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey.key}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: config.model || 'deepseek-chat',
          messages: [{ role: 'user', content: 'test' }],
          max_tokens: 1
        })
      })

      const data = await response.json()
      const isValid = response.ok && data.choices

      const updatedKeys = apiKeys.map(key => 
        key.id === apiKey.id 
          ? { ...key, status: isValid ? 'valid' : 'invalid', lastTested: Date.now() }
          : key
      )
      saveApiKeys(updatedKeys)

      return isValid
    } catch (error) {
      const updatedKeys = apiKeys.map(key => 
        key.id === apiKey.id 
          ? { ...key, status: 'invalid', lastTested: Date.now() }
          : key
      )
      saveApiKeys(updatedKeys)
      return false
    }
  }

  // 批量测试所有API密钥
  // 获取可用的API密钥（与App.jsx保持一致）
  const getAvailableApiKeys = () => {
    try {
      const savedKeys = localStorage.getItem('apiKeys')
      if (savedKeys) {
        const keys = JSON.parse(savedKeys)
        // 优先选择有效的密钥，如果没有有效密钥则使用所有密钥
        const validKeys = keys.filter(key => key.status === 'valid')
        return validKeys.length > 0 ? validKeys : keys
      }
    } catch (error) {
      console.error('获取API密钥失败:', error)
    }
    // 如果没有配置多密钥，回退到单密钥模式
    return config.apiKey ? [{ key: config.apiKey, name: '默认密钥' }] : []
  }

  // 打开配置管理器时加载保存的配置和API密钥
  const openConfigManager = () => {
    loadSavedConfigs()
    loadApiKeys(false) // 不自动清除API密钥
    setShowConfigManager(true)
    
    // 不再强制关闭多线程开关，保持用户当前的选择状态
    // 用户手动开启的多线程状态应该被保留
  }

  // 测试API可用性（支持多密钥）
  const testAPI = async () => {
    // 获取可用的API密钥
    const availableKeys = getAvailableApiKeys()
    
    if (availableKeys.length === 0) {
      onShowAlert('请先配置至少一个API密钥', 'error')
      return
    }

    onShowAlert('正在测试API连接...', 'info')
    
    try {
      // 使用第一个有效的密钥进行测试
      const testKey = availableKeys[0]
      const baseURL = config.baseURL?.trim() || 'https://api.deepseek.com'
      
      const apiUrl = baseURL ? `${baseURL.replace(/\/+$/, '')}/v1/chat/completions` : 'https://api.deepseek.com/v1/chat/completions'
      const options = {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${testKey.key}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: config.model || 'deepseek-chat',
          messages: [{ role: 'user', content: 'test' }],
          max_tokens: 1,
          stream: false
        })
      }
      
      const response = await fetch(apiUrl, options)
      
      // 检查响应内容类型
      const contentType = response.headers.get('content-type')
      let responseData
      
      if (contentType && contentType.includes('application/json')) {
        responseData = await response.json()
      } else {
        // 非JSON响应，可能是HTML错误页面
        const text = await response.text()
        throw new Error(`服务器返回非JSON响应: ${text.substring(0, 100)}...`)
      }
      
      if (response.ok) {
        // 通用API测试：检查常见的成功响应格式
        const isOpenAIFormat = responseData.choices && Array.isArray(responseData.choices)
        const isAzureFormat = responseData.choices && Array.isArray(responseData.choices)
        const isDeepSeekFormat = responseData.choices && Array.isArray(responseData.choices)
        const hasModels = responseData.data && Array.isArray(responseData.data) // models端点
        const hasCompletion = responseData.choices || responseData.completion // 各种完成格式
        
        if (isOpenAIFormat || isAzureFormat || isDeepSeekFormat || hasModels || hasCompletion) {
          onShowAlert('API连接成功', 'success')
        } else if (responseData.error) {
          // API返回了错误信息
          onShowAlert(`API错误: ${responseData.error.message || responseData.error.code}`, 'error')
        } else {
          // 其他成功的响应格式（可能是第三方API的特殊格式）
          onShowAlert('API连接成功（第三方API）', 'success')
        }
      } else {
        // 检查API返回的具体错误信息
        const errorMessage = responseData.error?.message || responseData.message || response.statusText
        onShowAlert(`API连接失败: ${errorMessage}`, 'error')
      }
    } catch (error) {
      console.error('API测试失败:', error)
      if (error.message.includes('非JSON响应')) {
        onShowAlert('API地址或密钥可能不正确，请检查：1. API密钥格式 2. 自定义API地址 3. 网络连接', 'error')
      } else {
        onShowAlert(`API连接失败: ${error.message}`, 'error')
      }
    }
  }

  return (
    <div className="config-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 style={{ margin: 0 }}>翻译配置</h3>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button 
            type="button"
            onClick={openConfigManager}
            disabled={translationStatus === 'translating'}
            style={{ 
              padding: '6px 12px', 
              fontSize: '13px',
              height: '32px',
              border: '1px solid #d1d5db',
              background: translationStatus === 'translating' ? '#f3f4f6' : 'transparent',
              color: translationStatus === 'translating' ? '#9ca3af' : '#6b7280',
              borderRadius: '6px',
              fontWeight: '500',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              cursor: translationStatus === 'translating' ? 'not-allowed' : 'pointer'
            }}
            onMouseOver={(e) => {
              if (translationStatus !== 'translating') {
                e.target.style.borderColor = '#3b82f6';
                e.target.style.color = '#3b82f6';
              }
            }}
            onMouseOut={(e) => {
              if (translationStatus !== 'translating') {
                e.target.style.borderColor = '#d1d5db';
                e.target.style.color = '#6b7280';
              }
            }}
          >
            配置管理
          </button>
        </div>
      </div>
      
      <div className="engine-options">
        {engines.map(engine => (
          <div
            key={engine.id}
            className={`engine-option ${config.engine === engine.id ? 'selected' : ''} ${translationStatus === 'translating' ? 'disabled' : ''}`}
            onClick={translationStatus === 'translating' ? undefined : () => handleEngineChange(engine.id)}
            style={{
              cursor: translationStatus === 'translating' ? 'not-allowed' : 'pointer',
              opacity: translationStatus === 'translating' ? 0.6 : 1
            }}
          >
            <h4>{engine.name}</h4>
          </div>
        ))}
      </div>

      <div className="form-group">
        <label>API密钥</label>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            type="password"
            value={config.apiKey}
            onChange={(e) => handleInputChange('apiKey', e.target.value)}
            placeholder="输入DeepSeek API密钥"
            style={{ flex: 1 }}
            disabled={isDisabled}
          />
          <button 
            type="button"
            onClick={testAPI}
            disabled={translationStatus === 'translating'}
            style={{
              padding: '8px 12px',
              background: translationStatus === 'translating' ? '#9ca3af' : '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: translationStatus === 'translating' ? 'not-allowed' : 'pointer',
              fontSize: '13px',
              fontWeight: '500',
              whiteSpace: 'nowrap',
              height: '38px'
            }}
            onMouseOver={(e) => {
              e.target.style.background = '#2563eb'
            }}
            onMouseOut={(e) => {
              e.target.style.background = '#3b82f6'
            }}
          >
            测试
          </button>
        </div>
      </div>

      <div className="form-group">
        <label>自定义API地址（可选）</label>
        <input
          type="url"
          value={config.baseURL}
          onChange={(e) => handleInputChange('baseURL', e.target.value)}
          placeholder="https://api.deepseek.com/v1"
          disabled={isDisabled}
        />
        <small style={{ color: '#64748b', fontSize: '12px' }}>
          用于第三方代理或自定义部署，留空使用官方API
        </small>
      </div>

      <div className="form-group">
        <label>模型名称</label>
        <input
          type="text"
          value={config.model || ''}
          onChange={(e) => handleInputChange('model', e.target.value)}
          placeholder="输入模型名称，如：deepseek-chat、deepseek-coder、deepseek-v3"
          disabled={isDisabled}
        />
        <small style={{ color: '#64748b', fontSize: '12px' }}>
          支持任意模型名称，如：deepseek-chat、deepseek-coder、deepseek-v3、deepseek-llm
        </small>
      </div>

      <div className="form-group">
        <label>目标语言</label>
        <select
          value={config.targetLang}
          onChange={(e) => handleInputChange('targetLang', e.target.value)}
          disabled={isDisabled}
        >
          {languages.map(lang => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>专有名词翻译表（可选）</label>
        <textarea
          rows={4}
          placeholder="每行一个映射，格式：原文=译文"
          onChange={(e) => handleInputChange('customDict', e.target.value)}
          disabled={translationStatus === 'translating'}
          style={{ 
            height: '120px',
            resize: 'none',
            overflow: 'auto'
          }}
        />
        <small style={{ color: '#64748b', fontSize: '12px' }}>
          例如：NASA=美国国家航空航天局
        </small>
      </div>

      {/* 配置管理弹窗 */}
      {showConfigManager && (
        <div className="modal-overlay" onClick={() => setShowConfigManager(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h4 className="modal-title" style={{ fontSize: '16px', fontWeight: '600', margin: 0, color: '#1f2937' }}>
                配置管理
              </h4>
              <button 
                type="button"
                className="modal-close"
                onClick={() => setShowConfigManager(false)}
              >
                ×
              </button>
            </div>

            <div className="modal-body">
              {/* 标签页导航 */}
              <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb', marginBottom: '20px' }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('import')}
                  style={{
                    padding: '10px 20px',
                    background: 'none',
                    border: 'none',
                    borderBottom: activeTab === 'import' ? '2px solid #3b82f6' : '2px solid transparent',
                    color: activeTab === 'import' ? '#3b82f6' : '#64748b',
                    cursor: 'pointer',
                    fontWeight: activeTab === 'import' ? '600' : '400',
                    fontSize: '13px'
                  }}
                >
                  导入导出
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('apiKeys')}
                  style={{
                    padding: '10px 20px',
                    background: 'none',
                    border: 'none',
                    borderBottom: activeTab === 'apiKeys' ? '2px solid #3b82f6' : '2px solid transparent',
                    color: activeTab === 'apiKeys' ? '#3b82f6' : '#64748b',
                    cursor: 'pointer',
                    fontWeight: activeTab === 'apiKeys' ? '600' : '400',
                    fontSize: '13px'
                  }}
                >
                  API密钥轮询
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('multithread')}
                  style={{
                    padding: '10px 20px',
                    background: 'none',
                    border: 'none',
                    borderBottom: activeTab === 'multithread' ? '2px solid #3b82f6' : '2px solid transparent',
                    color: activeTab === 'multithread' ? '#3b82f6' : '#64748b',
                    cursor: 'pointer',
                    fontWeight: activeTab === 'multithread' ? '600' : '400',
                    fontSize: '13px'
                  }}
                >
                  多线程翻译
                </button>
              </div>

              {/* API密钥轮询标签页 */}
              {activeTab === 'apiKeys' && (
                <div>
                  <div style={{ marginBottom: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                      <h4 style={{ margin: '0', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                        API密钥管理
                      </h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                          {apiKeyRotationEnabled ? '轮询已启用' : '轮询已关闭'}
                        </span>
                        <label style={{ position: 'relative', display: 'inline-block', width: '44px', height: '22px' }}>
                          <input
                            type="checkbox"
                            checked={apiKeyRotationEnabled}
                            onChange={toggleApiKeyRotation}
                            style={{ opacity: 0, width: 0, height: 0 }}
                          />
                          <span style={{
                            position: 'absolute',
                            cursor: 'pointer',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            backgroundColor: apiKeyRotationEnabled ? '#10b981' : '#d1d5db',
                            transition: '.4s',
                            borderRadius: '22px'
                          }}>
                            <span style={{
                              position: 'absolute',
                              content: '""',
                              height: '18px',
                              width: '18px',
                              left: apiKeyRotationEnabled ? '24px' : '2px',
                              bottom: '2px',
                              backgroundColor: 'white',
                              transition: '.4s',
                              borderRadius: '50%'
                            }} />
                          </span>
                        </label>
                      </div>
                    </div>
                    <p style={{ color: '#64748b', margin: '0 0 16px 0', fontSize: '12px', lineHeight: '1.4' }}>
                      添加多个API密钥可实现自动轮询，有效避免单个密钥的请求限制问题
                    </p>

                    {/* 添加API密钥表单 */}
                    <div style={{ 
                      padding: '16px', 
                      border: '1px solid #e5e7eb', 
                      borderRadius: '8px',
                      background: '#f8fafc',
                      marginBottom: '16px'
                    }}>
                      <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
                        <div style={{ flex: '1 1 200px', minWidth: '200px' }}>
                          <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', marginBottom: '4px', color: '#374151' }}>
                            秘钥备注（可选）
                          </label>
                          <input
                            type="text"
                            value={newApiKeyName}
                            onChange={(e) => setNewApiKeyName(e.target.value)}
                            placeholder="例如：主密钥、备用密钥1（可不填）"
                            style={{
                              width: '100%',
                              padding: '8px 12px',
                              border: '1px solid #d1d5db',
                              borderRadius: '6px',
                              fontSize: '13px'
                            }}
                          />
                        </div>
                        <div style={{ flex: '2 1 300px', minWidth: '300px' }}>
                          <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', marginBottom: '4px', color: '#374151' }}>
                            API密钥
                          </label>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <input
                              type="password"
                              value={newApiKey}
                              onChange={(e) => setNewApiKey(e.target.value)}
                              placeholder="输入DeepSeek API密钥"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '6px',
                                fontSize: '13px'
                              }}
                            />
                            <button 
                              type="button"
                              onClick={addApiKey}
                              style={{
                                padding: '8px 12px',
                                background: '#10b981',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '13px',
                                fontWeight: '500',
                                whiteSpace: 'nowrap',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              添加秘钥
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 批量操作按钮 - 移动到密钥列表上方右侧 */}
                  </div>

                  {/* API密钥列表 */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <h4 style={{ margin: '0', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                        已配置的API密钥 ({apiKeys.length})
                      </h4>
                      <div style={{ display: 'flex', gap: '8px' }}>
                      </div>
                    </div>
                    {apiKeys.length === 0 ? (
                      <p style={{ color: '#64748b', textAlign: 'center', margin: '40px 0', fontSize: '13px' }}>
                        暂无API密钥，请添加至少一个API密钥
                      </p>
                    ) : (
                      <div style={{ maxHeight: '400px', overflow: 'auto' }}>
                        {apiKeys.map((apiKey, index) => (
                          <div key={apiKey.id} style={{
                            padding: '16px',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            marginBottom: '12px',
                            background: 'white',
                            position: 'relative'
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                  <span style={{ 
                                    fontSize: '14px', 
                                    fontWeight: '600', 
                                    color: '#1f2937' 
                                  }}>
                                    {apiKey.name}
                                  </span>
                                  <span style={{
                                    padding: '2px 8px',
                                    borderRadius: '12px',
                                    fontSize: '11px',
                                    fontWeight: '500',
                                    background: apiKey.status === 'valid' ? '#dcfce7' : 
                                              apiKey.status === 'invalid' ? '#fee2e2' : '#f3f4f6',
                                    color: apiKey.status === 'valid' ? '#166534' : 
                                          apiKey.status === 'invalid' ? '#991b1b' : '#6b7280'
                                  }}>
                                    {apiKey.status === 'valid' ? '有效' : 
                                     apiKey.status === 'invalid' ? '无效' : '未测试'}
                                  </span>
                                </div>
                                <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                  ********
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button 
                                  type="button"
                                  onClick={() => testApiKey(apiKey)}
                                  style={{
                                    padding: '4px 8px',
                                    background: '#3b82f6',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '12px',
                                    fontWeight: '500'
                                  }}
                                >
                                  测试
                                </button>
                                <button 
                                  type="button"
                                  onClick={() => deleteApiKey(apiKey.id)}
                                  style={{
                                    padding: '4px 8px',
                                    background: '#ef4444',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '12px',
                                    fontWeight: '500'
                                  }}
                                >
                                  删除
                                </button>
                              </div>
                            </div>
                            {apiKey.lastTested && (
                              <div style={{ fontSize: '11px', color: '#9ca3af' }}>
                                最后测试: {new Date(apiKey.lastTested).toLocaleString()}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 多线程翻译标签页 */}
              {activeTab === 'multithread' && (
                <div>
                  <div style={{ 
                    padding: '20px', 
                    border: '2px solid #f59e0b', 
                    borderRadius: '8px',
                    background: '#fffbeb',
                    marginBottom: '20px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' }}>
                      <div style={{ 
                        fontSize: '18px', 
                        color: '#d97706',
                        flexShrink: 0
                      }}></div>
                      <div>
                        <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#92400e' }}>
                          重要警告
                        </h4>
                        <p style={{ margin: '0', fontSize: '13px', color: '#78350f', lineHeight: '1.5' }}>
                          多线程翻译功能可能导致翻译内容失败或出错。请谨慎使用此功能，建议仅在网络环境稳定且API密钥充足的情况下启用。
                        </p>
                      </div>
                    </div>
                  </div>

                  <div style={{ marginBottom: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <h4 style={{ margin: '0', fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                        多线程配置
                      </h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                          {multithreadEnabled ? '多线程已启用' : '多线程已关闭'}
                        </span>
                        <label style={{ position: 'relative', display: 'inline-block', width: '44px', height: '22px' }}>
                          <input
                            type="checkbox"
                            checked={multithreadEnabled}
                            onChange={(e) => {
                              const enabled = e.target.checked;
                              
                              // 检测是否开启密钥轮询
                              if (enabled && !apiKeyRotationEnabled) {
                                onShowAlert('请先启用API密钥轮询功能', 'error')
                                // 强制恢复checkbox状态为React状态的实际值
                                e.target.checked = multithreadEnabled;
                                return
                              }
                              
                              // 检测是否添加了轮询API密钥
                              if (enabled && apiKeys.length === 0) {
                                onShowAlert('请先添加至少一个API密钥', 'error')
                                // 强制恢复checkbox状态为React状态的实际值
                                e.target.checked = multithreadEnabled;
                                return
                              }
                              
                              // 检测是否有有效的API密钥
                              if (enabled) {
                                const validKeys = apiKeys.filter(key => key.status === 'valid')
                                if (validKeys.length === 0) {
                                  onShowAlert('请先测试并确保至少有一个有效的API密钥', 'error')
                                  // 强制恢复checkbox状态为React状态的实际值
                                  e.target.checked = multithreadEnabled;
                                  return
                                }
                              }
                              
                              // 更新React状态和保存配置到localStorage
                              setMultithreadEnabled(enabled)
                              localStorage.setItem('multithreadEnabled', enabled.toString())
                              saveMultithreadConfig(maxThreads, requestInterval)
                              
                              onShowAlert(`多线程翻译功能已${enabled ? '启用' : '关闭'}`, 'success')
                            }}
                            style={{ opacity: 0, width: 0, height: 0 }}
                          />
                          <span style={{
                            position: 'absolute',
                            cursor: 'pointer',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            backgroundColor: multithreadEnabled ? '#10b981' : '#d1d5db',
                            transition: '.4s',
                            borderRadius: '22px'
                          }}>
                            <span style={{
                              position: 'absolute',
                              content: '""',
                              height: '18px',
                              width: '18px',
                              left: multithreadEnabled ? '24px' : '2px',
                              bottom: '2px',
                              backgroundColor: 'white',
                              transition: '.4s',
                              borderRadius: '50%'
                            }} />
                          </span>
                        </label>
                      </div>
                    </div>
                    <p style={{ color: '#64748b', margin: '0 0 16px 0', fontSize: '12px', lineHeight: '1.4' }}>
                      启用多线程翻译需要先启用API密钥轮询功能
                    </p>
                    
                    <div style={{ 
                      padding: '16px', 
                      border: '1px solid #e5e7eb', 
                      borderRadius: '8px',
                      background: '#f8fafc'
                    }}>
                      <div style={{ display: 'flex', gap: '16px', marginBottom: '16px', flexWrap: 'wrap' }}>
                        <div style={{ flex: '1 1 200px', minWidth: '200px' }}>
                          <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '6px', color: '#374151' }}>
                            最大并发线程数
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="5"
                            step="1"
                            value={maxThreads}
                            onChange={(e) => handleMaxThreadsChange(e.target.value)}
                            onBlur={(e) => {
                              const inputValue = e.target.value;
                              const value = parseInt(inputValue);
                              // 检查是否为整数
                              if (isNaN(value) || value < 1 || !Number.isInteger(parseFloat(inputValue))) {
                                handleMaxThreadsChange(3);
                                onShowAlert('请输入有效的整数（1-5），已恢复默认值3', 'warning');
                              } else if (value > 5) {
                                handleMaxThreadsChange(3);
                                onShowAlert('最大并发线程数不能超过5，已恢复默认值3', 'warning');
                              }
                            }}
                            style={{
                              width: '100%',
                              padding: '8px 12px',
                              border: '1px solid #d1d5db',
                              borderRadius: '6px',
                              fontSize: '13px'
                            }}
                          />
                          <small style={{ color: '#64748b', fontSize: '12px', display: 'block', marginTop: '4px' }}>
                            建议值: 1-5，数值越大风险越高
                          </small>
                        </div>
                        
                        <div style={{ flex: '1 1 200px', minWidth: '200px' }}>
                          <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '6px', color: '#374151' }}>
                            请求间隔(毫秒)
                          </label>
                          <input
                            type="number"
                            min="100"
                            max="1000"
                            step="1"
                            value={requestInterval}
                            onChange={(e) => handleRequestIntervalChange(e.target.value)}
                            onBlur={(e) => {
                              const inputValue = e.target.value;
                              const value = parseInt(inputValue);
                              // 检查是否为整数
                              if (isNaN(value) || value < 100 || !Number.isInteger(parseFloat(inputValue))) {
                                handleRequestIntervalChange(500);
                                onShowAlert('请输入有效的整数（100-1000），已恢复默认值500ms', 'warning');
                              } else if (value > 1000) {
                                handleRequestIntervalChange(500);
                                onShowAlert('请求间隔不能超过1000ms，已恢复默认值500ms', 'warning');
                              }
                            }}
                            style={{
                              width: '100%',
                              padding: '8px 12px',
                              border: '1px solid #d1d5db',
                              borderRadius: '6px',
                              fontSize: '13px'
                            }}
                          />
                          <small style={{ color: '#64748b', fontSize: '12px', display: 'block', marginTop: '4px' }}>
                            建议值: 200-1000ms，避免API限制
                          </small>
                        </div>


                      </div>
                    </div>
                  </div>

                  <div style={{ 
                    padding: '16px', 
                    border: '1px solid #e5e7eb', 
                    borderRadius: '8px',
                    background: '#f8fafc'
                  }}>
                    <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                      使用说明
                    </h4>
                    
                    <div style={{ fontSize: '13px', color: '#4b5563', lineHeight: '1.6' }}>
                      <p style={{ margin: '0 0 8px 0' }}>
                        <strong>多线程翻译功能说明：</strong>
                      </p>
                      <ul style={{ margin: '0 0 16px 0', paddingLeft: '20px' }}>
                        <li>使用多个线程同时进行翻译请求，提高翻译速度</li>
                        <li>每个线程使用独立的API密钥进行请求</li>
                        <li>需要配置多个有效的API密钥才能正常工作</li>
                        <li>可能会触发API的速率限制或请求限制</li>
                        <li>翻译结果可能出现顺序错乱或内容丢失</li>
                      </ul>

                      <p style={{ margin: '0 0 8px 0' }}>
                        <strong>风险提示：</strong>
                      </p>
                      <ul style={{ margin: '0', paddingLeft: '20px' }}>
                        <li>可能导致翻译内容不完整或顺序错误</li>
                        <li>可能消耗大量API调用额度</li>
                        <li>可能被API服务商限制访问</li>
                        <li>建议先在小批量文本上测试</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* 导入导出标签页 */}
              {activeTab === 'import' && (
                <div>
                  {/* 自适应布局容器 */}
                  <div style={{ 
                    display: 'flex', 
                    gap: '16px', 
                    marginBottom: '20px',
                    flexDirection: 'row',
                    flexWrap: 'wrap'
                  }}>
                    {/* 保存当前配置 */}
                    <div style={{ 
                      flex: '1 1 300px', 
                      padding: '16px', 
                      border: '1px solid #e5e7eb', 
                      borderRadius: '8px',
                      minWidth: '280px',
                      background: '#f8fafc'
                    }}>
                      <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>保存当前配置</h4>
                      <div style={{ 
                        display: 'flex', 
                        gap: '0', 
                        alignItems: 'center', 
                        border: '1px solid #d1d5db', 
                        borderRadius: '6px', 
                        overflow: 'hidden',
                        background: 'white'
                      }}>
                        <input
                          type="text"
                          value={currentConfigName}
                          onChange={(e) => setCurrentConfigName(e.target.value)}
                          placeholder="输入配置名称"
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            border: 'none',
                            outline: 'none',
                            fontSize: '13px'
                          }}
                        />
                        <button 
                          type="button"
                          onClick={saveCurrentConfig}
                          style={{
                            padding: '8px 16px',
                            background: '#3b82f6',
                            color: 'white',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: '500',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          保存
                        </button>
                      </div>
                      <p style={{ color: '#64748b', margin: '8px 0 0 0', fontSize: '12px', lineHeight: '1.4' }}>
                        默认保存轮询秘钥及是否启用状况，配置文件是否有效取决于API设置是否正确。
                      </p>
                    </div>

                    {/* 上传配置 */}
                    <div style={{ 
                      flex: '1 1 300px', 
                      padding: '16px', 
                      border: '1px solid #e5e7eb', 
                      borderRadius: '8px',
                      minWidth: '280px',
                      background: '#f8fafc'
                    }}>
                      <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>上传配置文件</h4>
                      <p style={{ color: '#64748b', marginBottom: '16px', fontSize: '12px', lineHeight: '1.4' }}>
                        选择之前下载的JSON配置文件进行上传
                      </p>
                      <button 
                        type="button"
                        onClick={uploadConfig}
                        style={{
                          padding: '10px 20px',
                          background: '#10b981',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '14px',
                          fontWeight: '500',
                          width: '100%'
                        }}
                      >
                        选择配置文件上传
                      </button>
                    </div>
                  </div>

                  {/* 已保存的配置 */}
                  <div style={{ marginBottom: '16px' }}>
                    <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>已保存的配置</h4>
                    {savedConfigs.length === 0 ? (
                      <p style={{ color: '#64748b', textAlign: 'center', margin: '20px 0', fontSize: '13px' }}>暂无保存的配置</p>
                    ) : (
                      <div style={{ maxHeight: '300px', overflow: 'auto' }}>
                        {savedConfigs.map((savedConfig, index) => (
                          <div key={index} style={{
                            padding: '12px',
                            border: '1px solid #e5e7eb',
                            borderRadius: '6px',
                            marginBottom: '8px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            background: 'white'
                          }}>
                            <div>
                              <div style={{ fontWeight: '500', fontSize: '13px', color: '#1f2937' }}>{savedConfig.name}</div>
                              <div style={{ fontSize: '12px', color: '#64748b' }}>
                                {new Date(savedConfig.timestamp).toLocaleString()}
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              <button 
                                type="button"
                                onClick={() => loadConfig(savedConfig)}
                                style={{
                                  padding: '6px 12px',
                                  background: '#10b981',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  fontSize: '12px',
                                  fontWeight: '500'
                                }}
                              >
                                加载
                              </button>
                              <button 
                                type="button"
                                onClick={() => {
                                  onShowConfirm(
                                    `确定要下载配置 "${savedConfig.name}" 吗？`,
                                    () => downloadConfig(savedConfig)
                                  )
                                }}
                                style={{
                                  padding: '6px 12px',
                                  background: '#3b82f6',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  fontSize: '13px',
                                  fontWeight: '500'
                                }}
                              >
                                下载
                              </button>
                              <button 
                                type="button"
                                onClick={() => deleteConfig(savedConfig.name)}
                                style={{
                                  padding: '6px 12px',
                                  background: '#ef4444',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  fontSize: '13px',
                                  fontWeight: '500'
                                }}
                              >
                                删除
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ConfigPanel