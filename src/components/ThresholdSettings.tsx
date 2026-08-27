/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Bell,
  BellRing,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  Sliders,
  Save,
  RotateCcw,
  Check,
  Plus,
  Minus,
  Sparkles,
  Package,
  Layers,
  ArrowUpRight,
  Printer,
  ChevronDown,
  Info,
  ShieldCheck,
  CheckSquare,
  Square,
  HelpCircle,
  X
} from 'lucide-react';
import { Product, Category, User as UserType } from '../types';
import Pagination from './Pagination';

interface ThresholdSettingsProps {
  products: Product[];
  categories: Category[];
  categoriesList: string[];
  currentUser: UserType;
  onUpdateProduct: (product: Product) => Promise<void> | void;
  onBatchUpdateProducts?: (products: Product[]) => Promise<void> | void;
  onSelectProductForIntake?: (code: string) => void;
}

export default function ThresholdSettings({
  products,
  categories,
  categoriesList,
  currentUser,
  onUpdateProduct,
  onBatchUpdateProducts,
  onSelectProductForIntake
}: ThresholdSettingsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CRITICAL' | 'WARNING' | 'HEALTHY' | 'UNSET'>('ALL');
  const [sortBy, setSortBy] = useState<'CODE' | 'NAME' | 'STOCK' | 'THRESHOLD' | 'DEFICIT'>('DEFICIT');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Staged threshold changes: { [productCode]: number }
  const [stagedChanges, setStagedChanges] = useState<{ [code: string]: number }>({});
  const [savingCodes, setSavingCodes] = useState<{ [code: string]: boolean }>({});
  const [isBatchSaving, setIsBatchSaving] = useState(false);

  // Selected items for bulk operations
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [bulkThresholdInput, setBulkThresholdInput] = useState<number | ''>(5);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isCategoryPresetOpen, setIsCategoryPresetOpen] = useState(false);

  // Toast notification
  const [toastMsg, setToastMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const canEdit = currentUser.role === 'Admin' || currentUser.role === 'Staff';

  const showToast = (type: 'success' | 'error' | 'info', text: string) => {
    setToastMsg({ type, text });
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Get current working threshold (either from staged or original product)
  const getThreshold = (prod: Product): number => {
    if (stagedChanges[prod.code] !== undefined) {
      return stagedChanges[prod.code];
    }
    return prod.minStock ?? 0;
  };

  // Handle single threshold change staged in memory
  const handleThresholdChange = (code: string, value: number) => {
    const safeVal = Math.max(0, Math.floor(value));
    setStagedChanges(prev => ({
      ...prev,
      [code]: safeVal
    }));
  };

  // Quick step adjustment
  const handleStepThreshold = (prod: Product, step: number) => {
    const current = getThreshold(prod);
    handleThresholdChange(prod.code, Math.max(0, current + step));
  };

  // Save single item directly to Firebase
  const handleSaveSingle = async (prod: Product) => {
    if (!canEdit) {
      showToast('error', 'เฉพาะผู้ดูแลระบบ (Admin) หรือเจ้าหน้าที่ (Staff) เท่านั้นที่มีสิทธิ์แก้ไข');
      return;
    }

    const newMinStock = getThreshold(prod);
    setSavingCodes(prev => ({ ...prev, [prod.code]: true }));

    try {
      const updated: Product = {
        ...prod,
        minStock: newMinStock,
        updatedAt: new Date().toISOString()
      };
      await onUpdateProduct(updated);

      // Clear from staged
      setStagedChanges(prev => {
        const copy = { ...prev };
        delete copy[prod.code];
        return copy;
      });

      showToast('success', `✅ บันทึกจุดแจ้งเตือนของ "${prod.name}" เป็น ${newMinStock} ${prod.unit} สำเร็จ`);
    } catch (err: any) {
      showToast('error', `เกิดข้อผิดพลาดในการบันทึก: ${err.message || err}`);
    } finally {
      setSavingCodes(prev => ({ ...prev, [prod.code]: false }));
    }
  };

  // Save all staged changes in batch
  const handleSaveAllStaged = async () => {
    if (!canEdit) return;
    const modifiedCodes = Object.keys(stagedChanges);
    if (modifiedCodes.length === 0) return;

    setIsBatchSaving(true);
    try {
      const updatedProducts: Product[] = [];
      for (const code of modifiedCodes) {
        const prod = products.find(p => p.code === code);
        if (prod) {
          updatedProducts.push({
            ...prod,
            minStock: stagedChanges[code],
            updatedAt: new Date().toISOString()
          });
        }
      }

      if (onBatchUpdateProducts) {
        await onBatchUpdateProducts(updatedProducts);
      } else {
        for (const p of updatedProducts) {
          await onUpdateProduct(p);
        }
      }

      setStagedChanges({});
      showToast('success', `🎉 บันทึกการเปลี่ยนแปลงจุดแจ้งเตือนทั้งหมด ${updatedProducts.length} รายการ เรียบร้อยแล้ว`);
    } catch (err: any) {
      showToast('error', `เกิดข้อผิดพลาดในการบันทึกเป็นกลุ่ม: ${err.message || err}`);
    } finally {
      setIsBatchSaving(false);
    }
  };

  // Discard all staged changes
  const handleDiscardAllStaged = () => {
    setStagedChanges({});
    showToast('info', 'ยกเลิกการแก้ไขที่ยังไม่ได้บันทึกเรียบร้อย');
  };

  // Apply bulk threshold to selected products
  const handleApplyBulkThreshold = () => {
    if (selectedCodes.length === 0) {
      showToast('error', 'กรุณาเลือกรายการพัสดุอย่างน้อย 1 รายการ');
      return;
    }
    const val = Number(bulkThresholdInput);
    if (isNaN(val) || val < 0) {
      showToast('error', 'กรุณาระบุจำนวนจุดแจ้งเตือนให้ถูกต้อง (ตัวเลข >= 0)');
      return;
    }

    const nextStaged = { ...stagedChanges };
    selectedCodes.forEach(code => {
      nextStaged[code] = val;
    });

    setStagedChanges(nextStaged);
    setIsBulkModalOpen(false);
    showToast('info', `ปรับปรุงค่าในแบบร่าง ${selectedCodes.length} รายการเป็น ${val} (กด "บันทึกทั้งหมด" เพื่อจัดเก็บลงฐานข้อมูล)`);
  };

  // Apply Category Default Preset
  const handleApplyCategoryPreset = (categoryName: string, defaultMinStock: number) => {
    const targetProducts = products.filter(p => p.category === categoryName);
    if (targetProducts.length === 0) {
      showToast('error', `ไม่พบรายการพัสดุในหมวดหมู่ "${categoryName}"`);
      return;
    }

    const nextStaged = { ...stagedChanges };
    targetProducts.forEach(p => {
      nextStaged[p.code] = defaultMinStock;
    });

    setStagedChanges(nextStaged);
    setIsCategoryPresetOpen(false);
    showToast('info', `กำหนดเกณฑ์หมวดหมู่ "${categoryName}" จำนวน ${targetProducts.length} รายการ เป็น ${defaultMinStock} ในแบบร่าง`);
  };

  // Selection helpers
  const handleSelectAllFiltered = (checked: boolean) => {
    if (checked) {
      setSelectedCodes(filteredProducts.map(p => p.code));
    } else {
      setSelectedCodes([]);
    }
  };

  const handleToggleSelectOne = (code: string) => {
    setSelectedCodes(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  // Item status classification
  const getItemStatus = (prod: Product) => {
    const threshold = getThreshold(prod);
    if (threshold === 0) return { key: 'UNSET', label: 'ไม่ได้ตั้งเกณฑ์', color: 'slate', icon: HelpCircle };
    if (prod.quantity === 0) return { key: 'CRITICAL', label: 'หมดคลัง (0)', color: 'rose', icon: XCircle };
    if (prod.quantity <= threshold) return { key: 'CRITICAL', label: 'ต่ำกว่าเกณฑ์', color: 'rose', icon: AlertTriangle };
    if (prod.quantity <= threshold + 2) return { key: 'WARNING', label: 'ใกล้ถึงเกณฑ์', color: 'amber', icon: Bell };
    return { key: 'HEALTHY', label: 'สต็อกปกติ', color: 'emerald', icon: CheckCircle2 };
  };

  // Calculations for KPI Cards
  const stats = useMemo(() => {
    let criticalCount = 0;
    let warningCount = 0;
    let healthyCount = 0;
    let unsetCount = 0;

    products.forEach(p => {
      const threshold = getThreshold(p);
      if (threshold === 0) {
        unsetCount++;
      } else if (p.quantity <= threshold) {
        criticalCount++;
      } else if (p.quantity <= threshold + 2) {
        warningCount++;
      } else {
        healthyCount++;
      }
    });

    return {
      total: products.length,
      critical: criticalCount,
      warning: warningCount,
      healthy: healthyCount,
      unset: unsetCount,
      hasStagedCount: Object.keys(stagedChanges).length
    };
  }, [products, stagedChanges]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    return products.filter(prod => {
      // Category filter
      if (selectedCategory !== 'ALL' && prod.category !== selectedCategory) return false;

      // Status filter
      const status = getItemStatus(prod);
      if (statusFilter === 'CRITICAL' && status.key !== 'CRITICAL') return false;
      if (statusFilter === 'WARNING' && status.key !== 'WARNING') return false;
      if (statusFilter === 'HEALTHY' && status.key !== 'HEALTHY') return false;
      if (statusFilter === 'UNSET' && status.key !== 'UNSET') return false;

      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchCode = prod.code.toLowerCase().includes(q);
        const matchName = prod.name.toLowerCase().includes(q);
        const matchCat = (prod.category || '').toLowerCase().includes(q);
        const matchBuilding = (prod.building || '').toLowerCase().includes(q);
        const matchLocation = (prod.location || '').toLowerCase().includes(q);
        if (!matchCode && !matchName && !matchCat && !matchBuilding && !matchLocation) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      const tA = getThreshold(a);
      const tB = getThreshold(b);
      const deficitA = a.quantity - tA;
      const deficitB = b.quantity - tB;

      if (sortBy === 'DEFICIT') {
        // Sort lowest deficit first (most critical first)
        return deficitA - deficitB;
      }
      if (sortBy === 'STOCK') {
        return a.quantity - b.quantity;
      }
      if (sortBy === 'THRESHOLD') {
        return tB - tA;
      }
      if (sortBy === 'NAME') {
        return a.name.localeCompare(b.name, 'th');
      }
      return a.code.localeCompare(b.code);
    });
  }, [products, selectedCategory, statusFilter, searchTerm, sortBy, stagedChanges]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize);

  const hasStaged = Object.keys(stagedChanges).length > 0;
  const isAllSelected = filteredProducts.length > 0 && selectedCodes.length === filteredProducts.length;

  return (
    <div id="threshold-settings-container" className="space-y-6 animate-fade-in">
      
      {/* Top Header Card */}
      <div className="bg-gradient-to-r from-amber-600 via-indigo-700 to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-72 h-72 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/15 rounded-full text-xs font-bold backdrop-blur-md">
              <Sliders className="h-3.5 w-3.5 text-amber-300" />
              <span>ระบบควบคุมความต่อเนื่องของพัสดุ (Safety Stock Control)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              ตั้งค่าเกณฑ์แจ้งเตือนพัสดุขั้นต่ำ (Min Stock)
            </h1>
            <p className="text-indigo-100 text-xs sm:text-sm max-w-2xl leading-relaxed">
              กำหนดจุดแจ้งเตือนของวัสดุอุปกรณ์แต่ละรายการ เมื่อสต็อกคงเหลือลดลงถึงเกณฑ์ ระบบจะส่งสัญญาณเตือนทันทีเพื่อให้เบิกหรือจัดซื้อได้ทันท่วงที แก้ไขได้ตลอดเวลา
            </p>
          </div>

          {/* Quick Action Preset Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {canEdit && (
              <>
                <button
                  id="btn-open-category-preset"
                  type="button"
                  onClick={() => setIsCategoryPresetOpen(true)}
                  className="px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-bold backdrop-blur-md border border-white/20 transition-all flex items-center gap-2 cursor-pointer active:scale-95 shadow-sm"
                >
                  <Layers className="h-4 w-4 text-amber-300" />
                  <span>เกณฑ์มาตรฐานตามหมวด</span>
                </button>

                <button
                  id="btn-open-bulk-modal"
                  type="button"
                  onClick={() => {
                    if (selectedCodes.length === 0) {
                      showToast('info', 'กรุณาติ๊กเลือกรายการในตารางก่อนใช้งานการปรับเกณฑ์แบบกลุ่ม');
                    }
                    setIsBulkModalOpen(true);
                  }}
                  className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-amber-950 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer active:scale-95 shadow-md shadow-amber-950/20"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>ปรับเกณฑ์แบบกลุ่ม ({selectedCodes.length})</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* KPI Overview Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Critical (Low Stock & Out of Stock) */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'CRITICAL' ? 'ALL' : 'CRITICAL')}
          className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer select-none ${
            statusFilter === 'CRITICAL'
              ? 'bg-rose-50 border-rose-400 shadow-md ring-2 ring-rose-400/30'
              : 'bg-white border-slate-200 hover:border-rose-300 hover:shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">🚨 ต่ำกว่าเกณฑ์ / วิกฤต</span>
            <div className="p-2 bg-rose-100 text-rose-700 rounded-xl">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-rose-600">{stats.critical}</span>
            <span className="text-xs font-medium text-slate-400">รายการ</span>
          </div>
          <p className="text-[11px] text-rose-600 mt-1 font-medium">สต็อกคงเหลือ ≤ จุดแจ้งเตือน</p>
        </div>

        {/* Card 2: Warning (Near Threshold) */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'WARNING' ? 'ALL' : 'WARNING')}
          className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer select-none ${
            statusFilter === 'WARNING'
              ? 'bg-amber-50 border-amber-400 shadow-md ring-2 ring-amber-400/30'
              : 'bg-white border-slate-200 hover:border-amber-300 hover:shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">⚠️ ใกล้ถึงเกณฑ์เตือน</span>
            <div className="p-2 bg-amber-100 text-amber-800 rounded-xl">
              <Bell className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-amber-600">{stats.warning}</span>
            <span className="text-xs font-medium text-slate-400">รายการ</span>
          </div>
          <p className="text-[11px] text-amber-700 mt-1 font-medium">เหลือมากกว่าเกณฑ์ 1-2 ชิ้น</p>
        </div>

        {/* Card 3: Healthy */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'HEALTHY' ? 'ALL' : 'HEALTHY')}
          className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer select-none ${
            statusFilter === 'HEALTHY'
              ? 'bg-emerald-50 border-emerald-400 shadow-md ring-2 ring-emerald-400/30'
              : 'bg-white border-slate-200 hover:border-emerald-300 hover:shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">✅ สต็อกปลอดภัย</span>
            <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-emerald-600">{stats.healthy}</span>
            <span className="text-xs font-medium text-slate-400">รายการ</span>
          </div>
          <p className="text-[11px] text-emerald-600 mt-1 font-medium">มีพัสดุเพียงพอต่อการใช้งาน</p>
        </div>

        {/* Card 4: Total & Unset */}
        <div
          onClick={() => setStatusFilter('ALL')}
          className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer select-none ${
            statusFilter === 'ALL'
              ? 'bg-indigo-50 border-indigo-300 shadow-md ring-2 ring-indigo-300/30'
              : 'bg-white border-slate-200 hover:border-indigo-200 hover:shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">📦 พัสดุทั้งหมดในคลัง</span>
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-xl">
              <Package className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-indigo-700">{stats.total}</span>
            <span className="text-xs font-medium text-slate-400">รายการ</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 font-medium">
            {stats.unset > 0 ? `(ยังไม่ตั้งเกณฑ์: ${stats.unset} รายการ)` : 'ตั้งเกณฑ์ครบทุกรายการแล้ว'}
          </p>
        </div>
      </div>

      {/* Main Table & Filter Controls Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        
        {/* Search, Filter & Quick Controls Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            
            {/* Search Box */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="search-threshold-input"
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="ค้นหารหัส, ชื่ออุปกรณ์, อาคารจัดเก็บ, หมวดหมู่..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              />
              {searchTerm && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setCurrentPage(1);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Filters & Sorting */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              
              {/* Category Filter */}
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span className="text-slate-400 font-medium">หมวดหมู่:</span>
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="bg-transparent font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="ALL">ทุกหมวดหมู่ ({products.length})</option>
                  {categoriesList.map(cat => {
                    const count = products.filter(p => p.category === cat).length;
                    return (
                      <option key={cat} value={cat}>{cat} ({count})</option>
                    );
                  })}
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span className="text-slate-400 font-medium">สถานะ:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as any);
                    setCurrentPage(1);
                  }}
                  className="bg-transparent font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="ALL">สถานะทั้งหมด</option>
                  <option value="CRITICAL">🚨 ต่ำกว่าเกณฑ์ ({stats.critical})</option>
                  <option value="WARNING">⚠️ ใกล้ถึงเกณฑ์ ({stats.warning})</option>
                  <option value="HEALTHY">✅ ปกติ ({stats.healthy})</option>
                  <option value="UNSET">⚪ ยังไม่ตั้งเกณฑ์ ({stats.unset})</option>
                </select>
              </div>

              {/* Sort By */}
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span className="text-slate-400 font-medium">เรียงตาม:</span>
                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value as any);
                    setCurrentPage(1);
                  }}
                  className="bg-transparent font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="DEFICIT">ความเร่งด่วน (ต่ำกว่าเกณฑ์มากสุด)</option>
                  <option value="STOCK">จำนวนคงเหลือน้อยสุด</option>
                  <option value="THRESHOLD">จุดแจ้งเตือนสูงสุด</option>
                  <option value="CODE">รหัสพัสดุ (A-Z)</option>
                  <option value="NAME">ชื่อพัสดุ (ก-ฮ)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Quick Selection Toolbar for Bulk Mode */}
          {canEdit && (
            <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-100 text-xs">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectAllFiltered(!isAllSelected)}
                  className="inline-flex items-center gap-1.5 text-slate-600 hover:text-indigo-600 font-semibold cursor-pointer"
                >
                  {isAllSelected ? (
                    <CheckSquare className="h-4 w-4 text-indigo-600" />
                  ) : (
                    <Square className="h-4 w-4 text-slate-400" />
                  )}
                  <span>เลือกทั้งหมดที่แสดง ({filteredProducts.length} รายการ)</span>
                </button>

                {selectedCodes.length > 0 && (
                  <span className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                    เลือกอยู่ {selectedCodes.length} รายการ
                  </span>
                )}
              </div>

              {selectedCodes.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = { ...stagedChanges };
                      selectedCodes.forEach(c => { next[c] = 5; });
                      setStagedChanges(next);
                      showToast('info', `ตั้งเกณฑ์รายการที่เลือกเป็น 5 ชิ้นแล้ว`);
                    }}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold cursor-pointer transition-colors"
                  >
                    ตั้งเป็น 5 ชิ้น
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = { ...stagedChanges };
                      selectedCodes.forEach(c => { next[c] = 10; });
                      setStagedChanges(next);
                      showToast('info', `ตั้งเกณฑ์รายการที่เลือกเป็น 10 ชิ้นแล้ว`);
                    }}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold cursor-pointer transition-colors"
                  >
                    ตั้งเป็น 10 ชิ้น
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCodes([])}
                    className="px-2 py-1 text-slate-400 hover:text-slate-600 font-medium cursor-pointer"
                  >
                    ล้างการเลือก
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Product Table */}
        <div className="overflow-x-auto">
          {filteredProducts.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <Package className="h-10 w-10 mx-auto text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">ไม่พบรายการพัสดุที่ตรงกับเงื่อนไขการค้นหา</p>
              <p className="text-xs">ลองเปลี่ยนคำค้นหาหรือตัวกรองหมวดหมู่และสถานะ</p>
            </div>
          ) : (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50/80 text-slate-500 text-xs font-bold border-b border-slate-200 select-none">
                  {canEdit && (
                    <th className="p-3.5 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        onChange={(e) => handleSelectAllFiltered(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </th>
                  )}
                  <th className="p-3.5">รายการพัสดุ / รหัส</th>
                  <th className="p-3.5 text-center">หมวดหมู่</th>
                  <th className="p-3.5 text-center">คงเหลือปัจจุบัน</th>
                  <th className="p-3.5 text-center min-w-[220px]">
                    <div className="flex items-center justify-center gap-1">
                      <span>จุดแจ้งเตือนขั้นต่ำ (Min Stock)</span>
                      <Sliders className="h-3.5 w-3.5 text-amber-500" />
                    </div>
                  </th>
                  <th className="p-3.5 text-center">ระดับสต็อกเทียบเกณฑ์</th>
                  <th className="p-3.5 text-center">การดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedProducts.map((product) => {
                  const currentThreshold = getThreshold(product);
                  const isStaged = stagedChanges[product.code] !== undefined && stagedChanges[product.code] !== product.minStock;
                  const isSaving = savingCodes[product.code];
                  const status = getItemStatus(product);
                  const isSelected = selectedCodes.includes(product.code);

                  // Progress percentage calculation
                  const percentage = currentThreshold > 0 
                    ? Math.min(100, Math.round((product.quantity / currentThreshold) * 100))
                    : (product.quantity > 0 ? 100 : 0);

                  return (
                    <tr
                      key={product.code}
                      className={`hover:bg-slate-50/60 transition-colors ${
                        isStaged ? 'bg-amber-50/40' : ''
                      } ${isSelected ? 'bg-indigo-50/30' : ''}`}
                    >
                      {/* Checkbox */}
                      {canEdit && (
                        <td className="p-3.5 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectOne(product.code)}
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                        </td>
                      )}

                      {/* Product Name & Code */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 bg-slate-100 rounded-xl border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                            {product.imageUrl ? (
                              <img
                                src={product.imageUrl}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package className="h-5 w-5 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[11px] font-extrabold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">
                                {product.code}
                              </span>
                              {isStaged && (
                                <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded animate-pulse">
                                  ✏️ มีการแก้ไข
                                </span>
                              )}
                            </div>
                            <p className="font-bold text-slate-800 text-xs sm:text-sm mt-0.5 line-clamp-1">
                              {product.name}
                            </p>
                            {(product.building || product.location) && (
                              <p className="text-[11px] text-slate-400">
                                📍 {product.building} {product.location ? `(${product.location})` : ''}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="p-3.5 text-center">
                        <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-600 rounded-lg text-xs font-semibold">
                          {product.category || 'ทั่วไป'}
                        </span>
                      </td>

                      {/* Current Stock */}
                      <td className="p-3.5 text-center">
                        <div className="inline-flex flex-col items-center">
                          <span className={`px-2.5 py-1 rounded-xl text-xs sm:text-sm font-extrabold ${
                            product.quantity === 0
                              ? 'bg-rose-100 text-rose-700 border border-rose-200'
                              : product.quantity <= currentThreshold
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : product.quantity <= currentThreshold + 2
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {product.quantity} {product.unit}
                          </span>
                        </div>
                      </td>

                      {/* Threshold Input Stepper & Quick Presets */}
                      <td className="p-3.5">
                        <div className="flex flex-col items-center gap-1.5 max-w-[210px] mx-auto">
                          
                          {/* Stepper Input */}
                          <div className="flex items-center w-full gap-1">
                            <button
                              type="button"
                              disabled={!canEdit || currentThreshold <= 0}
                              onClick={() => handleStepThreshold(product, -1)}
                              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg font-bold transition-colors cursor-pointer"
                              title="ลดเกณฑ์ 1"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>

                            <div className="relative flex-1">
                              <input
                                type="number"
                                min="0"
                                disabled={!canEdit}
                                value={currentThreshold}
                                onChange={(e) => handleThresholdChange(product.code, Number(e.target.value) || 0)}
                                className={`w-full text-center font-extrabold text-sm py-1.5 px-2 rounded-xl border transition-all ${
                                  isStaged
                                    ? 'bg-amber-50 border-2 border-amber-400 text-amber-950 focus:ring-2 focus:ring-amber-400/20'
                                    : 'bg-slate-50 border-slate-200 text-slate-800 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500'
                                }`}
                              />
                            </div>

                            <button
                              type="button"
                              disabled={!canEdit}
                              onClick={() => handleStepThreshold(product, 1)}
                              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 rounded-lg font-bold transition-colors cursor-pointer"
                              title="เพิ่มเกณฑ์ 1"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {/* Quick Preset Value Pills */}
                          {canEdit && (
                            <div className="flex items-center justify-center gap-1 text-[10px]">
                              {[0, 3, 5, 10, 20].map(val => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => handleThresholdChange(product.code, val)}
                                  className={`px-1.5 py-0.5 rounded transition-all cursor-pointer font-semibold ${
                                    currentThreshold === val
                                      ? 'bg-indigo-600 text-white shadow-2xs'
                                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                  }`}
                                >
                                  {val}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Stock Health Progress Bar */}
                      <td className="p-3.5">
                        <div className="w-32 mx-auto space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-semibold">
                            <span className={`flex items-center gap-1 ${
                              status.key === 'CRITICAL' ? 'text-rose-600' :
                              status.key === 'WARNING' ? 'text-amber-600' :
                              status.key === 'HEALTHY' ? 'text-emerald-600' : 'text-slate-400'
                            }`}>
                              <status.icon className="h-3 w-3" />
                              <span>{status.label}</span>
                            </span>
                            <span className="text-slate-400 font-mono text-[10px]">
                              {currentThreshold > 0 ? `${percentage}%` : '-'}
                            </span>
                          </div>

                          {/* Bar */}
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                product.quantity === 0 ? 'bg-rose-500 w-0' :
                                product.quantity <= currentThreshold ? 'bg-rose-500' :
                                product.quantity <= currentThreshold + 2 ? 'bg-amber-400' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(100, Math.max(product.quantity > 0 ? 5 : 0, percentage))}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Action Buttons */}
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {canEdit && isStaged && (
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleSaveSingle(product)}
                              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer active:scale-95"
                              title="บันทึกจุดเตือนนี้ลงฐานข้อมูลทันที"
                            >
                              {isSaving ? (
                                <span className="animate-spin">⏳</span>
                              ) : (
                                <Save className="h-3.5 w-3.5" />
                              )}
                              <span>บันทึก</span>
                            </button>
                          )}

                          {onSelectProductForIntake && product.quantity <= currentThreshold && (
                            <button
                              type="button"
                              onClick={() => onSelectProductForIntake(product.code)}
                              className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 hover:border-indigo-600 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
                              title="เปิดหน้านำเข้าเพื่อเติมพัสดุนี้"
                            >
                              <Plus className="h-3.5 w-3.5 inline" />
                              <span>เติมสต็อก</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Table Pagination */}
        <Pagination
          currentPage={safeCurrentPage}
          totalItems={filteredProducts.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 25, 50, 100]}
          itemName="รายการ"
        />

        {/* Table Footer Summary */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            แสดง {filteredProducts.length} จากทั้งหมด {products.length} รายการ
            {selectedCodes.length > 0 && ` (เลือกอยู่ ${selectedCodes.length} รายการ)`}
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> ต่ำกว่าเกณฑ์</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> ใกล้ถึงเกณฑ์</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> ปลอดภัย</span>
          </div>
        </div>
      </div>

      {/* FLOATING BOTTOM STAGED SAVE BAR */}
      {hasStaged && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white px-6 py-4 rounded-2xl shadow-2xl border border-slate-700/80 backdrop-blur-md flex items-center gap-5 animate-scale-up max-w-xl w-[90vw]">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="p-2 bg-amber-400 text-amber-950 rounded-xl font-bold shrink-0">
              <Sliders className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-xs sm:text-sm truncate">
                มีการแก้ไขจุดแจ้งเตือน {stats.hasStagedCount} รายการ
              </h4>
              <p className="text-[11px] text-slate-300 truncate">
                ยังไม่ได้บันทึกลงฐานข้อมูล Firebase
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDiscardAllStaged}
              className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={isBatchSaving}
              onClick={handleSaveAllStaged}
              className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/30 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              {isBatchSaving ? (
                <span className="animate-spin">⏳ กำลังบันทึก...</span>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  <span>บันทึกทั้งหมด ({stats.hasStagedCount})</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* BULK ADJUSTMENT MODAL */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200 animate-scale-up">
            <div className="p-4 bg-gradient-to-r from-amber-600 to-indigo-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-300" />
                <h3 className="font-bold text-sm sm:text-base">ปรับปรุงเกณฑ์แจ้งเตือนแบบกลุ่ม</h3>
              </div>
              <button
                onClick={() => setIsBulkModalOpen(false)}
                className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm">
              <p className="text-slate-600">
                คุณกำลังปรับค่าแจ้งเตือนพัสดุขั้นต่ำของพัสดุจำนวน{' '}
                <strong className="text-indigo-600 font-extrabold">{selectedCodes.length}</strong> รายการที่เลือก
              </p>

              <div className="space-y-1.5">
                <label className="block font-bold text-slate-700">
                  กำหนดค่าจุดแจ้งเตือนใหม่ (ชิ้น/หน่วย)
                </label>
                <input
                  type="number"
                  min="0"
                  value={bulkThresholdInput}
                  onChange={(e) => setBulkThresholdInput(e.target.value !== '' ? Number(e.target.value) : '')}
                  className="w-full px-4 py-2.5 bg-slate-50 border-2 border-indigo-500/40 rounded-xl font-bold text-base text-slate-900 focus:outline-none focus:border-indigo-500"
                  placeholder="เช่น 5, 10, 20..."
                />
              </div>

              {/* Quick Values */}
              <div className="flex items-center gap-2 pt-1">
                <span className="text-slate-400 font-medium text-xs">ค่าด่วน:</span>
                {[0, 3, 5, 10, 15, 20].map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setBulkThresholdInput(v)}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 rounded-lg font-semibold text-xs transition-colors cursor-pointer"
                  >
                    {v}
                  </button>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsBulkModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={handleApplyBulkThreshold}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md shadow-indigo-600/20 cursor-pointer"
                >
                  นำไปใช้กับ {selectedCodes.length} รายการ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CATEGORY PRESET MODAL */}
      {isCategoryPresetOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-scale-up">
            <div className="p-4 bg-gradient-to-r from-indigo-700 to-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-amber-300" />
                <h3 className="font-bold text-sm sm:text-base">กำหนดเกณฑ์มาตรฐานตามหมวดหมู่</h3>
              </div>
              <button
                onClick={() => setIsCategoryPresetOpen(false)}
                className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm">
              <p className="text-slate-600">
                เลือกหมวดหมู่เพื่อตั้งค่าจุดแจ้งเตือนขั้นต่ำให้กับสินค้าทุกชิ้นในหมวดนั้นๆ โดยอัตโนมัติ:
              </p>

              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto space-y-1 pr-1">
                {categoriesList.map(cat => {
                  const itemsInCat = products.filter(p => p.category === cat);
                  return (
                    <div key={cat} className="pt-2 pb-2 flex items-center justify-between gap-3">
                      <div>
                        <h4 className="font-bold text-slate-800">{cat}</h4>
                        <p className="text-[11px] text-slate-400">มีพัสดุ {itemsInCat.length} รายการ</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {[3, 5, 10].map(val => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => handleApplyCategoryPreset(cat, val)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-700 rounded-lg font-bold text-xs transition-colors cursor-pointer"
                          >
                            ตั้งเป็น {val}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsCategoryPresetOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOAST FEEDBACK */}
      {toastMsg && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-xl border text-xs sm:text-sm font-bold flex items-center gap-2 animate-bounce-short ${
          toastMsg.type === 'success' ? 'bg-emerald-900 text-white border-emerald-700 shadow-emerald-950/20' :
          toastMsg.type === 'error' ? 'bg-rose-900 text-white border-rose-700 shadow-rose-950/20' :
          'bg-slate-900 text-white border-slate-700 shadow-slate-950/20'
        }`}>
          {toastMsg.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : toastMsg.type === 'error' ? (
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
          ) : (
            <Info className="h-4 w-4 text-indigo-400 shrink-0" />
          )}
          <span>{toastMsg.text}</span>
          <button
            onClick={() => setToastMsg(null)}
            className="ml-2 text-white/70 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
