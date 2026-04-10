import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Activity, Zap, Clock, AlertTriangle } from 'lucide-react';

interface PerformanceMetrics {
  fps: number;
  memoryUsage: number;
  loadTime: number;
  renderTime: number;
  errorCount: number;
}

const PerformanceMonitor: React.FC = () => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    fps: 0,
    memoryUsage: 0,
    loadTime: 0,
    renderTime: 0,
    errorCount: 0
  });
  const [isVisible, setIsVisible] = useState(false);

  // Only show in development
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    let animationId: number;

    const measureFPS = () => {
      frameCount++;
      const currentTime = performance.now();
      
      if (currentTime - lastTime >= 1000) {
        const fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
        setMetrics(prev => ({ ...prev, fps }));
        frameCount = 0;
        lastTime = currentTime;
      }
      
      animationId = requestAnimationFrame(measureFPS);
    };

    const measureMemory = () => {
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        const memoryUsage = Math.round(memory.usedJSHeapSize / 1024 / 1024); // MB
        setMetrics(prev => ({ ...prev, memoryUsage }));
      }
    };

    const measureLoadTime = () => {
      const loadTime = performance.timing.loadEventEnd - performance.timing.navigationStart;
      setMetrics(prev => ({ ...prev, loadTime }));
    };

    // Start measurements
    measureFPS();
    measureMemory();
    measureLoadTime();

    // Update memory usage every 2 seconds
    const memoryInterval = setInterval(measureMemory, 2000);

    // Toggle visibility with Ctrl+Shift+P
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'P') {
        setIsVisible(prev => !prev);
      }
    };

    document.addEventListener('keydown', handleKeyPress);

    return () => {
      cancelAnimationFrame(animationId);
      clearInterval(memoryInterval);
      document.removeEventListener('keydown', handleKeyPress);
    };
  }, []);

  const getPerformanceColor = (value: number, thresholds: { good: number; warning: number }) => {
    if (value <= thresholds.good) return 'text-green-600';
    if (value <= thresholds.warning) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getFPSColor = (fps: number) => getPerformanceColor(fps, { good: 55, warning: 30 });
  const getMemoryColor = (memory: number) => getPerformanceColor(memory, { good: 50, warning: 100 });

  if (!isVisible) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setIsVisible(true)}
          className="p-2 bg-gray-800 text-white rounded-full hover:bg-gray-700 transition-colors"
          title="Show Performance Monitor (Ctrl+Shift+P)"
        >
          <Activity className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed bottom-4 right-4 z-50 bg-gray-900 text-white rounded-lg p-4 shadow-lg border border-gray-700 min-w-64"
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold flex items-center space-x-2">
          <Activity className="w-4 h-4" />
          <span>Performance Monitor</span>
        </h3>
        <button
          onClick={() => setIsVisible(false)}
          className="text-gray-400 hover:text-white transition-colors"
        >
          ×
        </button>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="flex items-center space-x-1">
            <Zap className="w-3 h-3" />
            <span>FPS:</span>
          </span>
          <span className={getFPSColor(metrics.fps)}>
            {metrics.fps}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="flex items-center space-x-1">
            <Activity className="w-3 h-3" />
            <span>Memory:</span>
          </span>
          <span className={getMemoryColor(metrics.memoryUsage)}>
            {metrics.memoryUsage}MB
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="flex items-center space-x-1">
            <Clock className="w-3 h-3" />
            <span>Load Time:</span>
          </span>
          <span>
            {Math.round(metrics.loadTime)}ms
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="flex items-center space-x-1">
            <AlertTriangle className="w-3 h-3" />
            <span>Errors:</span>
          </span>
          <span className={metrics.errorCount > 0 ? 'text-red-400' : 'text-green-400'}>
            {metrics.errorCount}
          </span>
        </div>
      </div>

      <div className="mt-3 pt-2 border-t border-gray-700">
        <p className="text-xs text-gray-400">
          Press Ctrl+Shift+P to toggle
        </p>
      </div>
    </motion.div>
  );
};

export default PerformanceMonitor;
