/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Package, 
  Inbox, 
  AlertTriangle, 
  XCircle, 
  ArrowUpRight, 
  ArrowDownRight, 
  RefreshCcw, 
  Bell, 
  BookOpen, 
  Sliders, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight, 
  Search, 
  PieChart as PieIcon, 
  BarChart3, 
  TrendingUp, 
  Layers, 
  Calendar,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { Product, Transaction, User } from '../types';

interface DashboardProps {
  products: Product[];
  transactions: Transaction[];
  onNavigateToTab: (tab: string) => void;
  onSelectProductForIntake: (code: string) => void;
  currentUser: User;
}

export default function Dashboard({ 
  products, 
  transactions, 
  onNavigateToTab, 
  onSelectProductForIntake, 
  currentUser 
}: DashboardProps) {
  // -------------------------------------------------------------
  // 1. STATS CALCULATIONS
  // -------------------------------------------------------------
  const totalItems = products.length;
  const totalQuantity = products.reduce((acc, item) => acc + item.quantity, 0);
  const lowStockItems = products.filter(item => item.quantity <= item.minStock && item.quantity > 0);
  const outOfStockItems = products.filter(item => item.quantity === 0);
  const safeStockItems = products.filter(item => item.quantity > item.minStock);

  const totalIntakeQuantity = transactions
    .filter(t => t.type === 'INTAKE')
    .reduce((sum, t) => sum + (t.quantity || 0), 0);

  const totalWithdrawQuantity = transactions
    .filter(t => t.type === 'WITHDRAW')
    .reduce((sum, t) => sum + (t.quantity || 0), 0);

  // -------------------------------------------------------------
  // 2. CHART 1: STOCK STATUS DATA (Pie Chart)
  // -------------------------------------------------------------
  const stockStatusData = useMemo(() => {
    return [
      { name: 'ปลอดภัย (Safe)', value: safeStockItems.length, color: '#10b981' },
      { name: 'ใกล้หมด (Low Stock)', value: lowStockItems.length, color: '#f59e0b' },
      { name: 'หมดคลัง (Out of Stock)', value: outOfStockItems.length, color: '#ef4444' }
    ].filter(item => item.value > 0);
  }, [safeStockItems.length, lowStockItems.length, outOfStockItems.length]);

  // -------------------------------------------------------------
  // 3. CHART 2: INTAKE VS WITHDRAW DATA (Bar Chart)
  // -------------------------------------------------------------
  const [chartViewMode, setChartViewMode] = useState<'CATEGORY' | 'DAILY'>('CATEGORY');

  // Group by Category
  const categoryActivityData = useMemo(() => {
    const categoryMap: Record<string, { name: string; intake: number; withdraw: number }> = {};

    // Initialize all existing categories
    products.forEach(p => {
      if (p.category && !categoryMap[p.category]) {
        categoryMap[p.category] = { name: p.category, intake: 0, withdraw: 0 };
      }
    });

    transactions.forEach(tx => {
      const cat = tx.category || 'ทั่วไป';
      if (!categoryMap[cat]) {
        categoryMap[cat] = { name: cat, intake: 0, withdraw: 0 };
      }
      if (tx.type === 'INTAKE') {
        categoryMap[cat].intake += tx.quantity;
      } else {
        categoryMap[cat].withdraw += tx.quantity;
      }
    });

    return Object.values(categoryMap).filter(c => c.intake > 0 || c.withdraw > 0);
  }, [products, transactions]);

  // Group by recent 7 dates
  const dailyActivityData = useMemo(() => {
    const dayMap: Record<string, { date: string; intake: number; withdraw: number }> = {};
    
    // Sort transactions by date
    const sorted = [...transactions].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    
    sorted.forEach(tx => {
      const dateStr = tx.timestamp ? tx.timestamp.split('T')[0] : 'ไม่ระบุ';
      if (!dayMap[dateStr]) {
        dayMap[dateStr] = { date: dateStr, intake: 0, withdraw: 0 };
      }
      if (tx.type === 'INTAKE') {
        dayMap[dateStr].intake += tx.quantity;
      } else {
        dayMap[dateStr].withdraw += tx.quantity;
      }
    });

    const dates = Object.values(dayMap);
    return dates.slice(-7); // Last 7 active days
  }, [transactions]);

  // -------------------------------------------------------------
  // 4. CRITICAL STOCK ALERT - FILTER & PAGINATION
  // -------------------------------------------------------------
  const [alertFilter, setAlertFilter] = useState<'ALL' | 'OUT_OF_STOCK' | 'LOW_STOCK'>('ALL');
  const [alertSearch, setAlertSearch] = useState('');
  const [alertCurrentPage, setAlertCurrentPage] = useState(1);
  const alertPageSize = 5;

  const criticalItemsList = useMemo(() => {
    let list: Product[] = [];
    if (alertFilter === 'ALL') {
      list = [...outOfStockItems, ...lowStockItems];
    } else if (alertFilter === 'OUT_OF_STOCK') {
      list = [...outOfStockItems];
    } else {
      list = [...lowStockItems];
    }

    if (alertSearch.trim()) {
      const q = alertSearch.toLowerCase();
      list = list.filter(p => 
        p.name.toLowerCase().includes(q) || 
        p.code.toLowerCase().includes(q) || 
        (p.category && p.category.toLowerCase().includes(q)) ||
        (p.building && p.building.toLowerCase().includes(q))
      );
    }
    return list;
  }, [alertFilter, alertSearch, outOfStockItems, lowStockItems]);

  const alertTotalPages = Math.max(1, Math.ceil(criticalItemsList.length / alertPageSize));
  const alertPaginatedItems = useMemo(() => {
    const start = (alertCurrentPage - 1) * alertPageSize;
    return criticalItemsList.slice(start, start + alertPageSize);
  }, [criticalItemsList, alertCurrentPage, alertPageSize]);

  const handleAlertFilterChange = (filter: 'ALL' | 'OUT_OF_STOCK' | 'LOW_STOCK') => {
    setAlertFilter(filter);
    setAlertCurrentPage(1);
  };

  // -------------------------------------------------------------
  // 5. RECENT LOGS - FILTER & PAGINATION
  // -------------------------------------------------------------
  const [logFilter, setLogFilter] = useState<'ALL' | 'INTAKE' | 'WITHDRAW'>('ALL');
  const [logSearch, setLogSearch] = useState('');
  const [logCurrentPage, setLogCurrentPage] = useState(1);
  const logPageSize = 5;

  const filteredTransactions = useMemo(() => {
    let list = [...transactions];
    if (logFilter !== 'ALL') {
      list = list.filter(t => t.type === logFilter);
    }
    if (logSearch.trim()) {
      const q = logSearch.toLowerCase();
      list = list.filter(t => 
        t.productName.toLowerCase().includes(q) || 
        t.code.toLowerCase().includes(q) || 
        t.operator.toLowerCase().includes(q) || 
        (t.recipient && t.recipient.toLowerCase().includes(q))
      );
    }
    return list;
  }, [transactions, logFilter, logSearch]);

  const logTotalPages = Math.max(1, Math.ceil(filteredTransactions.length / logPageSize));
  const logPaginatedItems = useMemo(() => {
    const start = (logCurrentPage - 1) * logPageSize;
    return filteredTransactions.slice(start, start + logPageSize);
  }, [filteredTransactions, logCurrentPage, logPageSize]);

  const handleLogFilterChange = (filter: 'ALL' | 'INTAKE' | 'WITHDRAW') => {
    setLogFilter(filter);
    setLogCurrentPage(1);
  };

  return (
    <div id="dashboard-tab-content" className="space-y-6">
      {/* Header Panel */}
      <div id="dashboard-header" className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 md:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 id="dashboard-heading" className="text-lg sm:text-xl font-bold text-slate-900">
              ภาพรวมสโตร์และคลังพัสดุหอพัก
            </h2>
            <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold rounded-lg hidden sm:inline-block">
              Real-time Analytics
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            สรุปสถานะพัสดุคงเหลือ จุดสั่งซื้อ กราฟการเคลื่อนไหว และแจ้งเตือนพัสดุวิกฤต
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 w-full sm:w-auto shrink-0">
          <button
            id="btn-shortcut-catalog"
            onClick={() => onNavigateToTab('catalog')}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-800 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition-all border border-slate-200 active:scale-95"
          >
            <BookOpen className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>แคตตาล็อก</span>
          </button>
          <button
            id="btn-shortcut-intake"
            onClick={() => onNavigateToTab('intake')}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm shadow-emerald-600/20 cursor-pointer transition-all active:scale-95"
          >
            <ArrowDownRight className="h-4 w-4 shrink-0" />
            <span>นำเข้าพัสดุ</span>
          </button>
          <button
            id="btn-shortcut-withdraw"
            onClick={() => onNavigateToTab('withdraw')}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm shadow-amber-600/20 cursor-pointer transition-all active:scale-95"
          >
            <ArrowUpRight className="h-4 w-4 shrink-0" />
            <span>เบิกจ่ายพัสดุ</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div id="dashboard-kpi-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {/* KPI 1: Total Items */}
        <div id="kpi-total-items" className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4 hover:border-blue-300 transition-colors">
          <div className="p-3.5 bg-blue-50 text-blue-600 rounded-2xl">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">พัสดุทั้งหมด</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{totalItems}</p>
            <p className="text-xs text-slate-500 mt-0.5">รายการอุปกรณ์ที่ลงทะเบียน</p>
          </div>
        </div>

        {/* KPI 2: Total Quantity */}
        <div id="kpi-total-quantity" className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4 hover:border-indigo-300 transition-colors">
          <div className="p-3.5 bg-indigo-50 text-indigo-600 rounded-2xl">
            <Inbox className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">จำนวนรวมในคลัง</p>
            <p className="text-2xl font-black text-indigo-700 mt-0.5">{totalQuantity}</p>
            <p className="text-xs text-slate-500 mt-0.5">หน่วยนับรวมทั้งหมดในสโตร์</p>
          </div>
        </div>

        {/* KPI 3: Low Stock Warning */}
        <div id="kpi-low-stock" className={`bg-white p-5 rounded-2xl border shadow-xs flex items-center gap-4 transition-all ${lowStockItems.length > 0 ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200/80'}`}>
          <div className={`p-3.5 rounded-2xl ${lowStockItems.length > 0 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">ของเหลือน้อยกว่าเกณฑ์</p>
            <p className={`text-2xl font-black mt-0.5 ${lowStockItems.length > 0 ? 'text-amber-700' : 'text-slate-900'}`}>{lowStockItems.length}</p>
            <p className="text-xs text-slate-500 mt-0.5">รายการที่ต้องรีบเติมพัสดุ</p>
          </div>
        </div>

        {/* KPI 4: Out Of Stock */}
        <div id="kpi-out-of-stock" className={`bg-white p-5 rounded-2xl border shadow-xs flex items-center gap-4 transition-all ${outOfStockItems.length > 0 ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200/80'}`}>
          <div className={`p-3.5 rounded-2xl ${outOfStockItems.length > 0 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
            <XCircle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">ของหมดสต็อก</p>
            <p className={`text-2xl font-black mt-0.5 ${outOfStockItems.length > 0 ? 'text-rose-700' : 'text-slate-900'}`}>{outOfStockItems.length}</p>
            <p className="text-xs text-slate-500 mt-0.5">สินค้าที่มีค่าในคลังเป็นศูนย์</p>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* SUMMARY CHARTS SECTION (กราฟสรุปสถานะและสถิติคลังพัสดุ) */}
      {/* ------------------------------------------------------------- */}
      <div id="dashboard-charts-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CHART 1: Stock Status Distribution (Donut Chart) */}
        <div className="lg:col-span-4 bg-white p-5 md:p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <PieIcon className="h-4.5 w-4.5" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">สัดส่วนสถานะสต็อก</h3>
              </div>
              <span className="text-[11px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                รวม {totalItems} รายการ
              </span>
            </div>
            <p className="text-xs text-slate-500">อัตราส่วนความพร้อมใช้งานของพัสดุในคลัง</p>
          </div>

          <div className="h-56 w-full my-2 relative flex items-center justify-center">
            {totalItems === 0 ? (
              <p className="text-xs text-slate-400 text-center">ไม่มีข้อมูลพัสดุในระบบ</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stockStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {stockStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(val: number, name: string) => [`${val} รายการ (${((val / totalItems) * 100).toFixed(1)}%)`, name]}
                    contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', borderColor: '#e2e8f0', fontSize: '12px', fontWeight: 'bold' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Custom Legend with exact numbers and percentages */}
          <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-emerald-500"></span>
                <span className="text-slate-600 font-medium">ปลอดภัย (Safe)</span>
              </div>
              <span className="font-bold text-emerald-700">
                {safeStockItems.length} รายการ ({totalItems > 0 ? ((safeStockItems.length / totalItems) * 100).toFixed(0) : 0}%)
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-amber-500"></span>
                <span className="text-slate-600 font-medium">ใกล้หมด (Low Stock)</span>
              </div>
              <span className="font-bold text-amber-700">
                {lowStockItems.length} รายการ ({totalItems > 0 ? ((lowStockItems.length / totalItems) * 100).toFixed(0) : 0}%)
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-rose-500"></span>
                <span className="text-slate-600 font-medium">หมดสต็อก (Out of Stock)</span>
              </div>
              <span className="font-bold text-rose-700">
                {outOfStockItems.length} รายการ ({totalItems > 0 ? ((outOfStockItems.length / totalItems) * 100).toFixed(0) : 0}%)
              </span>
            </div>
          </div>
        </div>

        {/* CHART 2: Intake vs Withdraw Activity Volume (Bar Chart) */}
        <div className="lg:col-span-8 bg-white p-5 md:p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                  <BarChart3 className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">สถิติการเคลื่อนไหว พัสดุนำเข้า vs เบิกจ่าย</h3>
                  <p className="text-xs text-slate-500">เปรียบเทียบปริมาณจำนวนชิ้นระหว่างรับเข้าคลังและจ่ายออก</p>
                </div>
              </div>

              {/* Toggle View: By Category vs By Date */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl shrink-0 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setChartViewMode('CATEGORY')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    chartViewMode === 'CATEGORY' 
                      ? 'bg-white text-indigo-700 shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>ตามหมวดหมู่</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChartViewMode('DAILY')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    chartViewMode === 'DAILY' 
                      ? 'bg-white text-indigo-700 shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>7 วันล่าสุด</span>
                </button>
              </div>
            </div>

            {/* Quick Summary Pill Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-3">
              <div className="p-2.5 bg-emerald-50/70 border border-emerald-100 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-700">นำเข้ารวม</span>
                  <p className="text-base font-extrabold text-emerald-900">+{totalIntakeQuantity}</p>
                </div>
                <div className="p-1.5 bg-emerald-200/50 text-emerald-800 rounded-lg">
                  <ArrowDownRight className="h-4 w-4" />
                </div>
              </div>

              <div className="p-2.5 bg-amber-50/70 border border-amber-100 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-amber-700">เบิกจ่ายรวม</span>
                  <p className="text-base font-extrabold text-amber-900">-{totalWithdrawQuantity}</p>
                </div>
                <div className="p-1.5 bg-amber-200/50 text-amber-800 rounded-lg">
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>

              <div className="col-span-2 sm:col-span-1 p-2.5 bg-indigo-50/70 border border-indigo-100 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-indigo-700">รายการทั้งหมด</span>
                  <p className="text-base font-extrabold text-indigo-900">{transactions.length}</p>
                </div>
                <div className="p-1.5 bg-indigo-200/50 text-indigo-800 rounded-lg">
                  <RefreshCcw className="h-4 w-4" />
                </div>
              </div>
            </div>
          </div>

          {/* Bar Chart Container */}
          <div className="h-56 w-full pt-2">
            {transactions.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                ยังไม่มีประวัติการทำรายการเพื่อแสดงกราฟ
              </div>
            ) : chartViewMode === 'CATEGORY' ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryActivityData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="name" 
                    tick={{ fontSize: 11, fill: '#64748b' }} 
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', borderColor: '#e2e8f0', fontSize: '12px', fontWeight: 'bold' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  <Bar name="นำเข้า (Intake)" dataKey="intake" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar name="เบิกจ่าย (Withdraw)" dataKey="withdraw" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyActivityData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 11, fill: '#64748b' }} 
                    tickFormatter={(d) => d.substring(5)} // Show MM-DD
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', borderColor: '#e2e8f0', fontSize: '12px', fontWeight: 'bold' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  <Bar name="นำเข้า (Intake)" dataKey="intake" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar name="เบิกจ่าย (Withdraw)" dataKey="withdraw" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* MAIN TWO-PANEL SECTION WITH ADVANCED PAGINATION */}
      {/* ------------------------------------------------------------- */}
      <div id="dashboard-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* ============================================================= */}
        {/* LEFT PANEL: แจ้งเตือนระดับคลังพัสดุวิกฤต (Critical Stock Alert) */}
        {/* ============================================================= */}
        <div id="dashboard-low-stock-panel" className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs flex flex-col justify-between">
          <div>
            {/* Header with Title & Filter Controls */}
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-r from-amber-50/60 via-transparent to-transparent">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-amber-100 text-amber-700 rounded-xl">
                    <Bell className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">แจ้งเตือนระดับคลังพัสดุวิกฤต</h3>
                    <p className="text-xs text-slate-500">
                      พบพัสดุที่ต้องจัดหาเพิ่ม {criticalItemsList.length} รายการ
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => onNavigateToTab('thresholds')}
                    className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold rounded-xl border border-amber-200/80 flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="คลิกเพื่อจัดการและแก้ไขจุดแจ้งเตือนพัสดุขั้นต่ำ"
                  >
                    <Sliders className="h-3.5 w-3.5" />
                    <span>ตั้งค่าเกณฑ์</span>
                  </button>
                </div>
              </div>

              {/* Sub-Filters and Search */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mt-3.5 pt-3 border-t border-slate-200/60">
                {/* Search in Alert list */}
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={alertSearch}
                    onChange={(e) => {
                      setAlertSearch(e.target.value);
                      setAlertCurrentPage(1);
                    }}
                    placeholder="ค้นหาพัสดุวิกฤต..."
                    className="w-full pl-8.5 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => handleAlertFilterChange('ALL')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      alertFilter === 'ALL'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    ทั้งหมด ({[...outOfStockItems, ...lowStockItems].length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAlertFilterChange('OUT_OF_STOCK')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      alertFilter === 'OUT_OF_STOCK'
                        ? 'bg-white text-rose-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    หมดคลัง ({outOfStockItems.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAlertFilterChange('LOW_STOCK')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      alertFilter === 'LOW_STOCK'
                        ? 'bg-white text-amber-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    ใกล้หมด ({lowStockItems.length})
                  </button>
                </div>
              </div>
            </div>

            {/* Table Content */}
            <div className="p-2 sm:p-3">
              {criticalItemsList.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">พัสดุทุกรายการอยู่ในเกณฑ์ที่ปลอดภัย</p>
                  <p className="text-xs text-slate-400">ไม่มีรายการใดที่หมดคลังหรือต่ำกว่าจุดสั่งซื้อขั้นต่ำ</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="text-slate-400 text-[11px] font-bold border-b border-slate-100 uppercase tracking-wider">
                        <th className="p-2.5">รหัส / ชื่อพัสดุ</th>
                        <th className="p-2.5 text-center">คงเหลือ / ขั้นต่ำ</th>
                        <th className="p-2.5 text-center">สถานะ</th>
                        <th className="p-2.5 text-center">ดำเนินการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {alertPaginatedItems.map((item) => {
                        const isOut = item.quantity === 0;
                        return (
                          <tr key={item.code} className="hover:bg-slate-50/80 transition-colors">
                            <td className="p-2.5">
                              <div className="flex items-center gap-3">
                                {item.imageUrl ? (
                                  <img 
                                    src={item.imageUrl} 
                                    alt={item.name} 
                                    referrerPolicy="no-referrer"
                                    className="h-10 w-10 object-cover rounded-xl bg-slate-100 border border-slate-200 shrink-0" 
                                  />
                                ) : (
                                  <div className="h-10 w-10 bg-slate-100 text-slate-400 flex items-center justify-center rounded-xl font-bold shrink-0 text-xs">
                                    <Package className="h-5 w-5" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-800 text-xs sm:text-sm truncate">{item.name}</p>
                                  <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
                                    <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-mono font-bold">
                                      {item.code}
                                    </span>
                                    <span className="text-[10px] text-slate-400 truncate">
                                      {item.category}
                                    </span>
                                    {item.building && (
                                      <span className="text-[10px] text-slate-400 font-medium">📍 {item.building}</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="p-2.5 text-center">
                              <div className="inline-flex flex-col items-center">
                                <span className={`font-black text-xs sm:text-sm ${isOut ? 'text-rose-600' : 'text-amber-700'}`}>
                                  {item.quantity} <span className="text-[11px] font-normal text-slate-500">/ {item.minStock} {item.unit}</span>
                                </span>
                              </div>
                            </td>
                            <td className="p-2.5 text-center">
                              <span className={`inline-block px-2 py-0.5 rounded-lg text-[10px] sm:text-xs font-bold ${
                                isOut 
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200' 
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}>
                                {isOut ? '🔴 หมดสต็อก' : '🟡 ใกล้หมด'}
                              </span>
                            </td>
                            <td className="p-2.5 text-center">
                              <button
                                id={`btn-replenish-${item.code}`}
                                type="button"
                                onClick={() => onSelectProductForIntake(item.code)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-xs flex items-center justify-center gap-1 mx-auto"
                                title="เปิดหน้าต่างนำเข้าพัสดุเพิ่มเข้าคลัง"
                              >
                                <ArrowDownRight className="h-3.5 w-3.5" />
                                <span>เติมสต็อก</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* ALERT PAGINATION FOOTER */}
          {criticalItemsList.length > 0 && (
            <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <span>แสดง</span>
                <strong>{Math.min(criticalItemsList.length, (alertCurrentPage - 1) * alertPageSize + 1)}</strong>
                <span>-</span>
                <strong>{Math.min(criticalItemsList.length, alertCurrentPage * alertPageSize)}</strong>
                <span>จาก</span>
                <strong className="text-amber-700">{criticalItemsList.length}</strong>
                <span>รายการ</span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setAlertCurrentPage(1)}
                  disabled={alertCurrentPage === 1}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="หน้าแรกสุด"
                >
                  <ChevronsLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAlertCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={alertCurrentPage === 1}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="หน้าก่อนหน้า"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>

                {/* Page Number Chips */}
                {Array.from({ length: alertTotalPages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === alertTotalPages || Math.abs(p - alertCurrentPage) <= 1)
                  .map((p, idx, arr) => {
                    const prevP = arr[idx - 1];
                    return (
                      <React.Fragment key={p}>
                        {prevP && p - prevP > 1 && <span className="px-1 text-slate-400">...</span>}
                        <button
                          type="button"
                          onClick={() => setAlertCurrentPage(p)}
                          className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            alertCurrentPage === p
                              ? 'bg-amber-600 text-white shadow-xs'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {p}
                        </button>
                      </React.Fragment>
                    );
                  })}

                <button
                  type="button"
                  onClick={() => setAlertCurrentPage(prev => Math.min(alertTotalPages, prev + 1))}
                  disabled={alertCurrentPage === alertTotalPages}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="หน้าถัดไป"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAlertCurrentPage(alertTotalPages)}
                  disabled={alertCurrentPage === alertTotalPages}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="หน้าสุดท้าย"
                >
                  <ChevronsRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ============================================================= */}
        {/* RIGHT PANEL: ประวัติเบิก-จ่าย ล่าสุด (Recent Transactions) */}
        {/* ============================================================= */}
        <div id="dashboard-recent-logs" className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs flex flex-col justify-between">
          <div>
            {/* Header with Title & Filter Controls */}
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-r from-indigo-50/40 via-transparent to-transparent">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-indigo-100 text-indigo-700 rounded-xl">
                    <RefreshCcw className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">ประวัติเบิก-จ่าย ล่าสุด</h3>
                    <p className="text-xs text-slate-500">
                      ทั้งหมด {filteredTransactions.length} รายการ
                    </p>
                  </div>
                </div>

                <button
                  id="btn-all-logs-shortcut"
                  type="button"
                  onClick={() => onNavigateToTab('logs')}
                  className="px-2.5 py-1.5 text-xs text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 rounded-xl font-bold cursor-pointer flex items-center gap-1 transition-colors"
                >
                  <span>ดูทั้งหมด</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>

              {/* Sub-Filters and Search */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mt-3.5 pt-3 border-t border-slate-200/60">
                {/* Search in Transactions list */}
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => {
                      setLogSearch(e.target.value);
                      setLogCurrentPage(1);
                    }}
                    placeholder="ค้นหาชื่อพัสดุ, ผู้เบิก..."
                    className="w-full pl-8.5 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0">
                  <button
                    type="button"
                    onClick={() => handleLogFilterChange('ALL')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      logFilter === 'ALL'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    ทั้งหมด
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLogFilterChange('INTAKE')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      logFilter === 'INTAKE'
                        ? 'bg-white text-emerald-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    นำเข้า
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLogFilterChange('WITHDRAW')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      logFilter === 'WITHDRAW'
                        ? 'bg-white text-amber-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    เบิกจ่าย
                  </button>
                </div>
              </div>
            </div>

            {/* Transaction List Items */}
            <div className="p-4">
              {filteredTransactions.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  ไม่มีประวัติการทำรายการตรงกับเงื่อนไขที่เลือก
                </div>
              ) : (
                <div className="space-y-3">
                  {logPaginatedItems.map((tx) => {
                    const isIntake = tx.type === 'INTAKE';
                    const timeFormatted = tx.timestamp ? tx.timestamp.replace('T', ' ').substring(0, 16) : '-';

                    return (
                      <div 
                        key={tx.id} 
                        className="p-3 bg-slate-50/70 hover:bg-slate-100/70 rounded-xl border border-slate-200/60 transition-all flex items-start gap-3 group"
                      >
                        <div className="mt-0.5 shrink-0">
                          {isIntake ? (
                            <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl border border-emerald-200">
                              <ArrowDownRight className="h-4 w-4" />
                            </div>
                          ) : (
                            <div className="p-2 bg-amber-100 text-amber-700 rounded-xl border border-amber-200">
                              <ArrowUpRight className="h-4 w-4" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-bold text-slate-800 text-xs sm:text-sm truncate leading-tight">
                                {tx.productName}
                              </p>
                              <span className="text-[10px] font-mono text-slate-500 bg-white px-1.5 py-0.2 rounded border border-slate-200 inline-block mt-1">
                                {tx.code}
                              </span>
                            </div>
                            <span className={`text-xs sm:text-sm font-black px-2 py-0.5 rounded-lg shrink-0 ${
                              isIntake ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}>
                              {isIntake ? '+' : '-'}{tx.quantity} {tx.unit || 'หน่วย'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 pt-1.5 border-t border-slate-200/50">
                            <span>ผู้บันทึก: <strong className="text-slate-700 font-semibold">{tx.operator}</strong></span>
                            <span className="text-slate-400 font-mono text-[10px]">{timeFormatted}</span>
                          </div>

                          {tx.recipient && tx.recipient !== '-' && (
                            <div className="mt-1.5 text-[11px] bg-white text-slate-700 px-2 py-1 rounded-lg border border-slate-200/80 inline-flex items-center gap-1">
                              <span className="font-semibold text-slate-400">ผู้ขอเบิก:</span> 
                              <span className="font-bold text-indigo-700">{tx.recipient}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* LOGS PAGINATION FOOTER */}
          {filteredTransactions.length > 0 && (
            <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <span>แสดง</span>
                <strong>{Math.min(filteredTransactions.length, (logCurrentPage - 1) * logPageSize + 1)}</strong>
                <span>-</span>
                <strong>{Math.min(filteredTransactions.length, logCurrentPage * logPageSize)}</strong>
                <span>จาก</span>
                <strong className="text-indigo-700">{filteredTransactions.length}</strong>
                <span>รายการ</span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setLogCurrentPage(1)}
                  disabled={logCurrentPage === 1}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="หน้าแรกสุด"
                >
                  <ChevronsLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLogCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={logCurrentPage === 1}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="หน้าก่อนหน้า"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>

                {/* Page Number Chips */}
                {Array.from({ length: logTotalPages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === logTotalPages || Math.abs(p - logCurrentPage) <= 1)
                  .map((p, idx, arr) => {
                    const prevP = arr[idx - 1];
                    return (
                      <React.Fragment key={p}>
                        {prevP && p - prevP > 1 && <span className="px-1 text-slate-400">...</span>}
                        <button
                          type="button"
                          onClick={() => setLogCurrentPage(p)}
                          className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            logCurrentPage === p
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {p}
                        </button>
                      </React.Fragment>
                    );
                  })}

                <button
                  type="button"
                  onClick={() => setLogCurrentPage(prev => Math.min(logTotalPages, prev + 1))}
                  disabled={logCurrentPage === logTotalPages}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="หน้าถัดไป"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLogCurrentPage(logTotalPages)}
                  disabled={logCurrentPage === logTotalPages}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="หน้าสุดท้าย"
                >
                  <ChevronsRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
