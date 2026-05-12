import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BotIcon, XIcon, SendIcon } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend } from
'recharts';
interface FloatingChatBotProps {
  monthlySalesData: any[];
  categoryDistribution: any[];
  rdcPerformance: any[];
  topProducts: any[];
}
// ─── Chart Bot Types & Data ───
interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  chartType?: 'line' | 'bar' | 'pie';
  chartData?: any[];
  chartConfig?: {
    dataKey?: string;
    xKey?: string;
    colors?: string[];
    nameKey?: string;
    valueKey?: string;
  };
}
function buildInitialChatMessages(
  monthlySalesData: any[],
  topProducts: any[],
  categoryDistribution: any[])
  : ChatMessage[] {
  return [
  {
    id: 'welcome',
    role: 'bot',
    text: 'Hi Isabella! I\'m your Chart Bot — ask me anything about your business data and I\'ll visualize it for you. Try questions like "Show me monthly sales" or "Top selling products".'
  },
  {
    id: 'q1',
    role: 'user',
    text: 'Show me the monthly sales trend'
  },
  {
    id: 'a1',
    role: 'bot',
    text: "Here's the monthly sales trend for the last 6 months.",
    chartType: 'line',
    chartData: monthlySalesData,
    chartConfig: {
      dataKey: 'sales',
      xKey: 'month'
    }
  },
  {
    id: 'q2',
    role: 'user',
    text: 'What are the top selling products?'
  },
  {
    id: 'a2',
    role: 'bot',
    text: 'Here are your top 5 products by revenue.',
    chartType: 'bar',
    chartData: topProducts,
    chartConfig: {
      dataKey: 'revenue',
      xKey: 'name'
    }
  },
  {
    id: 'q3',
    role: 'user',
    text: 'Break down sales by category'
  },
  {
    id: 'a3',
    role: 'bot',
    text: 'Sales distribution across categories.',
    chartType: 'pie',
    chartData: categoryDistribution,
    chartConfig: {
      nameKey: 'name',
      valueKey: 'value',
      colors: categoryDistribution.map((c) => c.color || '#7c3aed')
    }
  }];
}

function findBotResponse(
  input: string,
  monthlySalesData: any[],
  topProducts: any[],
  categoryDistribution: any[],
  rdcPerformance: any[])
  : Omit<ChatMessage, 'id' | 'role'> {
  const botResponses: Record<string, Omit<ChatMessage, 'id' | 'role'>> = {
    'rdc performance': {
      text: "Here's how each RDC is performing.",
      chartType: 'bar',
      chartData: rdcPerformance,
      chartConfig: {
        dataKey: 'sales',
        xKey: 'name'
      }
    },
    'order volume': {
      text: 'Order volume trend.',
      chartType: 'line',
      chartData: monthlySalesData,
      chartConfig: {
        dataKey: 'orders',
        xKey: 'month'
      }
    },
    'sales vs target': {
      text: 'Sales trend overview.',
      chartType: 'bar',
      chartData: monthlySalesData,
      chartConfig: {
        dataKey: 'sales',
        xKey: 'month'
      }
    },
    category: {
      text: 'Category breakdown.',
      chartType: 'pie',
      chartData: categoryDistribution,
      chartConfig: {
        nameKey: 'name',
        valueKey: 'value',
        colors: categoryDistribution.map((c) => c.color || '#7c3aed')
      }
    }
  };

  const lower = input.toLowerCase();
  for (const [key, response] of Object.entries(botResponses)) {
    if (lower.includes(key)) return response;
  }
  if (
  lower.includes('sales') ||
  lower.includes('revenue') ||
  lower.includes('trend'))
  {
    return {
      text: "Here's the sales trend over the last 6 months. Revenue is on an upward trajectory with December being the strongest month.",
      chartType: 'line',
      chartData: monthlySalesData,
      chartConfig: {
        dataKey: 'sales',
        xKey: 'month'
      }
    };
  }
  if (
  lower.includes('product') ||
  lower.includes('top') ||
  lower.includes('best'))
  {
    return {
      text: 'Here are the top performing products by revenue.',
      chartType: 'bar',
      chartData: topProducts,
      chartConfig: {
        dataKey: 'revenue',
        xKey: 'name'
      }
    };
  }
  return {
    text: 'I can help you visualize sales trends, top products, category breakdowns, RDC performance, and order volumes. Try asking about any of those!'
  };
}
export function FloatingChatBot({
  monthlySalesData,
  categoryDistribution,
  rdcPerformance,
  topProducts
}: FloatingChatBotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const seededMessages = buildInitialChatMessages(
    monthlySalesData,
    topProducts,
    categoryDistribution
  );
  const [messages, setMessages] = useState<ChatMessage[]>(seededMessages);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    });
  };
  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);
  const handleSend = () => {
    if (!input.trim()) return;
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: input.trim()
    };
    const botResponse = findBotResponse(
      input.trim(),
      monthlySalesData,
      topProducts,
      categoryDistribution,
      rdcPerformance
    );
    const botMsg: ChatMessage = {
      id: `bot-${Date.now()}`,
      role: 'bot',
      ...botResponse
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
  const renderMiniChart = (msg: ChatMessage) => {
    if (!msg.chartType || !msg.chartData) return null;
    if (msg.chartType === 'line') {
      return (
        <div className="mt-3 bg-slate-50 rounded-lg p-3 border border-slate-100">
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={msg.chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey={msg.chartConfig?.xKey || 'month'}
                tick={{
                  fontSize: 10,
                  fill: '#64748b'
                }} />
              
              <YAxis
                tick={{
                  fontSize: 10,
                  fill: '#64748b'
                }}
                tickFormatter={(v) =>
                v >= 1000000 ?
                `₱${(v / 1000000).toFixed(1)}M` :
                v >= 1000 ?
                `${(v / 1000).toFixed(0)}K` :
                `${v}`
                } />
              
              <Tooltip
                formatter={(value: number) => [
                value >= 1000 ? `₱${value.toLocaleString()}` : value,
                '']
                } />
              
              <Line
                type="monotone"
                dataKey={msg.chartConfig?.dataKey || 'sales'}
                stroke="#0d9488"
                strokeWidth={2.5}
                dot={{
                  fill: '#0d9488',
                  r: 3.5
                }} />
              
            </LineChart>
          </ResponsiveContainer>
        </div>);

    }
    if (msg.chartType === 'bar') {
      return (
        <div className="mt-3 bg-slate-50 rounded-lg p-3 border border-slate-100">
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={msg.chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey={msg.chartConfig?.xKey || 'name'}
                tick={{
                  fontSize: 9,
                  fill: '#64748b'
                }}
                interval={0}
                angle={-20}
                textAnchor="end"
                height={50} />
              
              <YAxis
                tick={{
                  fontSize: 10,
                  fill: '#64748b'
                }}
                tickFormatter={(v) =>
                v >= 1000000 ?
                `₱${(v / 1000000).toFixed(1)}M` :
                v >= 1000 ?
                `₱${(v / 1000).toFixed(0)}K` :
                `${v}`
                } />
              
              <Tooltip
                formatter={(value: number) => [
                `₱${value.toLocaleString()}`,
                '']
                } />
              
              <Bar
                dataKey={msg.chartConfig?.dataKey || 'revenue'}
                fill="#0d9488"
                radius={[4, 4, 0, 0]} />
              
            </BarChart>
          </ResponsiveContainer>
        </div>);

    }
    if (msg.chartType === 'pie') {
      return (
        <div className="mt-3 bg-slate-50 rounded-lg p-3 border border-slate-100">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={msg.chartData}
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={75}
                paddingAngle={4}
                dataKey={msg.chartConfig?.valueKey || 'value'}>
                
                {msg.chartData!.map((entry: any, index: number) =>
                <Cell
                  key={`cell-${index}`}
                  fill={
                  msg.chartConfig?.colors?.[index] ||
                  ['#0d9488', '#0ea5e9', '#f59e0b', '#8b5cf6'][index % 4]
                  } />

                )}
              </Pie>
              <Tooltip formatter={(value: number) => [`${value}%`, '']} />
              <Legend
                verticalAlign="bottom"
                height={30}
                formatter={(value) =>
                <span className="text-[10px] text-slate-600">{value}</span>
                } />
              
            </PieChart>
          </ResponsiveContainer>
        </div>);

    }
    return null;
  };
  const quickQuestions = [
  'Show me monthly sales trend',
  'Top selling products',
  'Category breakdown',
  'RDC performance',
  'Order volume'];

  return (
    <>
      {/* Floating Button */}
      <motion.button
        initial={{
          scale: 0
        }}
        animate={{
          scale: 1
        }}
        whileHover={{
          scale: 1.05
        }}
        whileTap={{
          scale: 0.95
        }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-[70] h-14 w-14 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-lg shadow-teal-500/30 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
        aria-label={isOpen ? 'Close AI Assistant' : 'Open AI Assistant'}>
        
        <AnimatePresence mode="wait">
          {isOpen ?
          <motion.div
            key="close"
            initial={{
              opacity: 0,
              rotate: -90
            }}
            animate={{
              opacity: 1,
              rotate: 0
            }}
            exit={{
              opacity: 0,
              rotate: 90
            }}
            transition={{
              duration: 0.2
            }}>
            
              <XIcon className="h-6 w-6" />
            </motion.div> :

          <motion.div
            key="bot"
            initial={{
              opacity: 0,
              rotate: 90
            }}
            animate={{
              opacity: 1,
              rotate: 0
            }}
            exit={{
              opacity: 0,
              rotate: -90
            }}
            transition={{
              duration: 0.2
            }}>
            
              <BotIcon className="h-6 w-6" />
            </motion.div>
          }
        </AnimatePresence>

        {/* Pulse effect when closed */}
        {!isOpen &&
        <span className="absolute inset-0 rounded-full bg-teal-500 opacity-20 animate-ping"></span>
        }
      </motion.button>

      {/* Chat Drawer */}
      <AnimatePresence>
        {isOpen &&
        <motion.div
          initial={{
            opacity: 0,
            y: 20,
            scale: 0.95
          }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1
          }}
          exit={{
            opacity: 0,
            y: 20,
            scale: 0.95
          }}
          transition={{
            duration: 0.3,
            ease: [0.23, 1, 0.32, 1]
          }}
          className="fixed inset-0 sm:inset-auto sm:bottom-24 sm:right-6 z-[65] sm:w-[420px] sm:h-[600px] bg-white sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-sm">
                  <BotIcon className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 leading-tight">
                    AI Assistant
                  </h2>
                  <p className="text-xs text-slate-500">
                    Ask about your business data
                  </p>
                </div>
              </div>
              <button
              onClick={() => setIsOpen(false)}
              className="sm:hidden p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="Close">
              
                <XIcon className="h-5 w-5" />
              </button>
            </div>

            {/* Chat Messages Area */}
            <div className="flex-1 overflow-y-auto bg-slate-50/50 p-4 space-y-4">
              {messages.map((msg, i) =>
            <motion.div
              key={msg.id}
              initial={{
                opacity: 0,
                y: 12
              }}
              animate={{
                opacity: 1,
                y: 0
              }}
              transition={{
                duration: 0.3,
                delay: i < seededMessages.length ? 0 : 0.1
              }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              
                  {msg.role === 'bot' &&
              <div className="h-7 w-7 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center mr-2 mt-1 flex-shrink-0">
                      <BotIcon className="h-3.5 w-3.5 text-teal-600" />
                    </div>
              }
                  <div
                className={`max-w-[85%] ${msg.role === 'user' ? 'bg-teal-600 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 shadow-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm'}`}>
                
                    <p
                  className={`text-sm leading-relaxed ${msg.role === 'user' ? 'text-white' : 'text-slate-700'}`}>
                  
                      {msg.text}
                    </p>
                    {msg.role === 'bot' && renderMiniChart(msg)}
                  </div>
                </motion.div>
            )}
              <div ref={messagesEndRef} className="h-1" />
            </div>

            {/* Quick Questions & Input Area */}
            <div className="bg-white border-t border-slate-100 p-4 flex-shrink-0">
              <div className="flex gap-2 mb-3 overflow-x-auto pb-1 scrollbar-hide">
                {quickQuestions.map((q) =>
              <button
                key={q}
                onClick={() => {
                  setInput(q);
                  setTimeout(() => {
                    const userMsg: ChatMessage = {
                      id: `user-${Date.now()}`,
                      role: 'user',
                      text: q
                    };
                    const botResponse = findBotResponse(
                      q,
                      monthlySalesData,
                      topProducts,
                      categoryDistribution,
                      rdcPerformance
                    );
                    const botMsg: ChatMessage = {
                      id: `bot-${Date.now()}`,
                      role: 'bot',
                      ...botResponse
                    };
                    setMessages((prev) => [...prev, userMsg, botMsg]);
                    setInput('');
                  }, 50);
                }}
                className="flex-shrink-0 px-3 py-1.5 text-xs font-medium rounded-full bg-white border border-slate-200 text-slate-600 hover:border-teal-300 hover:text-teal-700 hover:bg-teal-50 transition-colors shadow-sm">
                
                    {q}
                  </button>
              )}
              </div>

              <div className="flex items-center gap-2">
                <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question..."
                className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all" />
              
                <button
                onClick={handleSend}
                disabled={!input.trim()}
                className="h-10 w-10 rounded-xl bg-teal-600 text-white flex items-center justify-center hover:bg-teal-700 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors flex-shrink-0 shadow-sm"
                aria-label="Send message">
                
                  <SendIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        }
      </AnimatePresence>
    </>);

}