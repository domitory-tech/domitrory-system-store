/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Search, ArrowUpRight, ArrowDownRight, Filter, Calendar, Edit2, Trash2, AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Transaction, Product, User } from '../types';

interface LogsProps {
  transactions: Transaction[];
  categories: string[];
  products?: Product[];
  currentUser?: User | null;
  onUpdateTransaction?: (oldTx: Transaction, updatedTx: Transaction) => void;
  onDeleteTransaction?: (tx: Transaction) => void;
}

export default function Logs({
  transactions,
  categories,
  products = [],
  currentUser,
  onUpdateTransaction,
  onDeleteTransaction
}: LogsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<'ALL' | 'INTAKE' | 'WITHDRAW'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Admin Edit Transaction modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editQuantity, setEditQuantity] = useState<number>(0);
  const [editOperator, setEditOperator] = useState('');
  const [editRecipient, setEditRecipient] = useState('');
  const [editNote, setEditNote] = useState('');

  // Admin Delete Transaction modal states
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // กรองรายการประวัติ
  const filteredLogs = useMemo(() => {
    return transactions.filter(log => {
      const matchesSearch = log.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            log.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            log.operator.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (log.recipient && log.recipient.toLowerCase().includes(searchQuery.toLowerCase())) ||
                            (log.id && log.id.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesType = selectedType === 'ALL' || log.type === selectedType;
      const matchesCategory = selectedCategory === 'ALL' || log.category === selectedCategory;

      return matchesSearch && matchesType && matchesCategory;
    });
  }, [transactions, searchQuery, selectedType, selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, currentPage, pageSize]);

  const handleOpenEdit = (tx: Transaction) => {
    if (!currentUser || currentUser.role !== 'Admin') {
      alert('⚠️ เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถแก้ไขรายการประวัติและยอดนำเข้าได้');
      return;
    }
    setEditingTx(tx);
    setEditQuantity(tx.quantity);
    setEditOperator(tx.operator);
    setEditRecipient(tx.recipient || '');
    setEditNote(tx.note || '');
    setIsEditModalOpen(true);
  };

  const handleSaveEditTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx || !onUpdateTransaction) return;
    if (editQuantity <= 0) {
      alert('กรุณากรอกจำนวนที่มากกว่า 0');
      return;
    }

    const updatedTx: Transaction = {
      ...editingTx,
      quantity: Number(editQuantity),
      operator: editOperator.trim() || editingTx.operator,
      recipient: editRecipient.trim() || undefined,
      note: editNote.trim() || undefined
    };

    onUpdateTransaction(editingTx, updatedTx);
    setIsEditModalOpen(false);
    setEditingTx(null);
  };

  const handleOpenDelete = (tx: Transaction) => {
    if (!currentUser || currentUser.role !== 'Admin') {
      alert('⚠️ เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถลบรายการได้');
      return;
    }
    setDeletingTx(tx);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!deletingTx || !onDeleteTransaction) return;
    onDeleteTransaction(deletingTx);
    setIsDeleteModalOpen(false);
    setDeletingTx(null);
  };

  // Find product for stock impact preview in modal
  const targetProduct = editingTx ? products.find(p => p.code === editingTx.code) : null;
  const currentStock = targetProduct ? targetProduct.quantity : 0;
  const diff = editingTx ? editQuantity - editingTx.quantity : 0;
  const projectedStock = editingTx
    ? (editingTx.type === 'INTAKE' ? currentStock + diff : currentStock - diff)
    : currentStock;

  return (
    <div id="logs-tab-content" className="space-y-6">
      {/* Filters Board */}
      <div id="logs-filters-panel" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">ประวัติการเคลื่อนไหวพัสดุ (Transaction Logs)</h2>
            <p className="text-sm text-slate-500 mt-1">สมุดบันทึกรายการนำเข้า-เบิกจ่ายทั้งหมดแบบละเอียด ตรวจสอบย้อนหลังได้ทันที</p>
          </div>
          {/* Admin Mode Badge */}
          <div className="flex items-center gap-2">
            {currentUser?.role === 'Admin' && (
              <span className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-800 text-xs font-bold rounded-lg border border-amber-200 shadow-sm">
                <span className="h-2 w-2 bg-amber-500 rounded-full"></span>
                สิทธิ์ Admin: แก้ไขจำนวนนำเข้า & ประวัติได้
              </span>
            )}
            <span className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-lg border border-indigo-200 shadow-sm">
              <span className="h-2 w-2 bg-indigo-500 rounded-full animate-pulse"></span>
              ซิงค์ฐานข้อมูล Cloud Firestore
            </span>
          </div>
        </div>

        {/* Filters and Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3">
          {/* Search bar */}
          <div className="sm:col-span-2 md:col-span-5 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="h-5 w-5" />
            </div>
            <input
              id="logs-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อพัสดุ, รหัสสินค้า, ผู้ทำรายการ หรือผู้รับ..."
              className="block w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm"
            />
          </div>

          {/* Type filter */}
          <div className="sm:col-span-1 md:col-span-3">
            <select
              id="logs-type-select"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as any)}
              className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm cursor-pointer"
            >
              <option value="ALL">รายการทุกประเภท</option>
              <option value="INTAKE">🟢 รายการนำเข้า (Intake)</option>
              <option value="WITHDRAW">🟠 รายการเบิกจ่าย (Withdraw)</option>
            </select>
          </div>

          {/* Category filter */}
          <div className="sm:col-span-1 md:col-span-4 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Filter className="h-5 w-5" />
            </div>
            <select
              id="logs-category-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="block w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm appearance-none cursor-pointer"
            >
              <option value="ALL">ทุกหมวดหมู่อุปกรณ์</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table Content */}
      <div id="logs-table-panel" className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        {filteredLogs.length === 0 ? (
          <div className="p-16 text-center text-slate-400">
            <Calendar className="h-12 w-12 mx-auto text-slate-300 mb-4" />
            <p className="text-base font-semibold text-slate-600">ไม่พบข้อมูลประวัติทำรายการ</p>
            <p className="text-xs text-slate-400 mt-1">ลองเปลี่ยนการตั้งค่าการกรองของคุณ เพื่อค้นหาข้อมูลอื่นๆ</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50/75 text-slate-500 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider">
                  <th className="p-4 pl-6">ID รายการ</th>
                  <th className="p-4">รหัส / อุปกรณ์</th>
                  <th className="p-4">ประเภท</th>
                  <th className="p-4 text-center">จำนวนทำรายการ</th>
                  <th className="p-4 text-center">ผลลัพธ์ยอดคลัง</th>
                  <th className="p-4">ผู้ทำรายการ</th>
                  <th className="p-4">ผู้รับพัสดุ</th>
                  <th className="p-4">วัน-เวลาบันทึก</th>
                  {currentUser?.role === 'Admin' && (
                    <th className="p-4 text-center pr-6">จัดการ (Admin)</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    {/* Log ID */}
                    <td className="p-4 pl-6 text-slate-400 font-mono text-[11px]">
                      {log.id.split('-').slice(1).join('-') || log.id}
                    </td>

                    {/* Product Code & Name */}
                    <td className="p-4">
                      <div>
                        <p className="font-semibold text-slate-800 line-clamp-1">{log.productName}</p>
                        <span className="text-[10px] bg-slate-50 text-slate-500 font-mono font-bold px-1.5 py-0.5 rounded">{log.code}</span>
                      </div>
                    </td>

                    {/* Type Badge */}
                    <td className="p-4">
                      {log.type === 'INTAKE' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-100">
                          <ArrowUpRight className="h-3.5 w-3.5" /> นำเข้า
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-50 text-amber-700 text-xs font-semibold rounded-full border border-amber-100">
                          <ArrowDownRight className="h-3.5 w-3.5" /> เบิกจ่าย
                        </span>
                      )}
                    </td>

                    {/* Transaction Quantity */}
                    <td className="p-4 text-center font-bold text-sm text-slate-800">
                      {log.type === 'INTAKE' ? '+' : '-'}{log.quantity}
                    </td>

                    {/* Stock Transition */}
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5 text-xs">
                        <span className="text-slate-400 font-medium">{log.prevQuantity}</span>
                        <span className="text-slate-300">→</span>
                        <span className="text-slate-800 font-bold">{log.newQuantity}</span>
                      </div>
                    </td>

                    {/* Operator */}
                    <td className="p-4 text-slate-600 font-medium text-xs">
                      {log.operator}
                    </td>

                    {/* Recipient */}
                    <td className="p-4">
                      {log.recipient && log.recipient !== '-' ? (
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold text-slate-700">{log.recipient}</p>
                          {log.note && <p className="text-[10px] text-slate-400 leading-tight italic line-clamp-1" title={log.note}>{log.note}</p>}
                        </div>
                      ) : (
                        <span className="text-slate-300 text-xs">-</span>
                      )}
                    </td>

                    {/* Timestamp */}
                    <td className="p-4 text-slate-400 text-xs font-medium whitespace-nowrap">
                      {log.timestamp}
                    </td>

                    {/* Admin Action Buttons */}
                    {currentUser?.role === 'Admin' && (
                      <td className="p-4 text-center pr-6">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            id={`logs-edit-btn-${log.id}`}
                            onClick={() => handleOpenEdit(log)}
                            className="p-1.5 bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                            title="แก้ไขจำนวนและรายละเอียดรายการ (Admin)"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            id={`logs-del-btn-${log.id}`}
                            onClick={() => handleOpenDelete(log)}
                            className="p-1.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                            title="ลบรายการและคืนยอดสต็อก (Admin)"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* LOGS PAGINATION FOOTER */}
        {filteredLogs.length > 0 && (
          <div className="p-4 border-t border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span>แสดง</span>
                <strong className="text-slate-900">{Math.min(filteredLogs.length, (currentPage - 1) * pageSize + 1)}</strong>
                <span>-</span>
                <strong className="text-slate-900">{Math.min(filteredLogs.length, currentPage * pageSize)}</strong>
                <span>จากทั้งหมด</span>
                <strong className="text-indigo-700">{filteredLogs.length}</strong>
                <span>รายการ</span>
              </div>

              {/* Page size selector */}
              <div className="flex items-center gap-1 ml-2">
                <span className="text-slate-400">หน้าละ:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="หน้าแรกสุด"
              >
                <ChevronsLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="หน้าก่อนหน้า"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {/* Page Number Chips */}
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2)
                .map((p, idx, arr) => {
                  const prevP = arr[idx - 1];
                  return (
                    <React.Fragment key={p}>
                      {prevP && p - prevP > 1 && <span className="px-1 text-slate-400">...</span>}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(p)}
                        className={`min-w-[32px] h-8 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          currentPage === p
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
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="หน้าถัดไป"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="หน้าสุดท้าย"
              >
                <ChevronsRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ADMIN EDIT TRANSACTION MODAL */}
      {isEditModalOpen && editingTx && (
        <div id="admin-edit-tx-modal" className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-5 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Edit2 className="h-5 w-5" /> แก้ไขรายการ {editingTx.type === 'INTAKE' ? 'นำเข้าพัสดุ' : 'เบิกจ่ายพัสดุ'}
                </h3>
                <p className="text-xs text-blue-100 mt-0.5 font-mono">{editingTx.id}</p>
              </div>
              <span className="text-[11px] bg-white/20 px-2.5 py-1 rounded-full font-bold">
                Admin Only
              </span>
            </div>

            <form onSubmit={handleSaveEditTx} className="p-6 space-y-4">
              {/* Product Info Card */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs">
                <p className="font-bold text-slate-800 text-sm">{editingTx.code} - {editingTx.productName}</p>
                <p className="text-slate-500">หมวดหมู่: {editingTx.category}</p>
                <p className="text-slate-500">วันเวลาที่ทำรายการเดิม: {editingTx.timestamp}</p>
              </div>

              {/* Quantity Input */}
              <div className="space-y-1.5">
                <label htmlFor="edit-tx-qty" className="block text-xs font-bold text-slate-700">
                  แก้ไขจำนวนที่{editingTx.type === 'INTAKE' ? 'นำเข้า' : 'เบิกจ่าย'} (เดิม: {editingTx.quantity})
                </label>
                <input
                  id="edit-tx-qty"
                  type="number"
                  required
                  min="1"
                  value={editQuantity}
                  onChange={(e) => setEditQuantity(Number(e.target.value))}
                  className="block w-full px-4 py-2.5 bg-white border-2 border-indigo-300 rounded-xl text-slate-900 font-bold text-base focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              {/* Live Stock Impact Calculation */}
              <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl space-y-1 text-xs">
                <p className="font-bold text-indigo-900 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                  การคำนวณผลกระทบต่อยอดสต็อกคงเหลือปัจจุบัน:
                </p>
                <div className="flex justify-between items-center text-slate-700 pt-1">
                  <span>ยอดคลังปัจจุบัน: <strong>{currentStock}</strong></span>
                  <span>ผลต่างจำนวน: <strong>{diff >= 0 ? `+${diff}` : diff}</strong></span>
                  <span className="text-indigo-700 font-bold">สต็อกใหม่: <strong>{projectedStock}</strong></span>
                </div>
              </div>

              {/* Operator */}
              <div className="space-y-1">
                <label htmlFor="edit-tx-operator" className="block text-xs font-semibold text-slate-700">
                  ผู้ทำรายการ
                </label>
                <input
                  id="edit-tx-operator"
                  type="text"
                  required
                  value={editOperator}
                  onChange={(e) => setEditOperator(e.target.value)}
                  className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm"
                />
              </div>

              {/* Recipient (If Withdraw) */}
              {editingTx.type === 'WITHDRAW' && (
                <div className="space-y-1">
                  <label htmlFor="edit-tx-recipient" className="block text-xs font-semibold text-slate-700">
                    ผู้รับพัสดุ / หน่วยงาน
                  </label>
                  <input
                    id="edit-tx-recipient"
                    type="text"
                    value={editRecipient}
                    onChange={(e) => setEditRecipient(e.target.value)}
                    className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm"
                  />
                </div>
              )}

              {/* Note */}
              <div className="space-y-1">
                <label htmlFor="edit-tx-note" className="block text-xs font-semibold text-slate-700">
                  หมายเหตุ / เหตุผลการแก้ไข
                </label>
                <input
                  id="edit-tx-note"
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="เช่น ปรับแก้จำนวนคลาดเคลื่อน..."
                  className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl font-semibold transition-all cursor-pointer text-sm"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-md shadow-indigo-100 hover:shadow-lg transition-all cursor-pointer text-sm"
                >
                  บันทึกการแก้ไข
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN DELETE TRANSACTION MODAL */}
      {isDeleteModalOpen && deletingTx && (
        <div id="admin-delete-tx-modal" className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-rose-100 shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-rose-50 p-5 text-rose-800 border-b border-rose-100 flex items-start gap-3">
              <AlertTriangle className="h-6 w-6 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-base">ยืนยันการลบรายการประวัติ</h3>
                <p className="text-xs text-rose-600 mt-0.5 font-mono">{deletingTx.id}</p>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              <p className="text-sm text-slate-800 leading-relaxed">
                คุณแน่ใจหรือไม่ว่าต้องการลบรายการ {deletingTx.type === 'INTAKE' ? 'นำเข้า' : 'เบิกจ่าย'} ของพัสดุ <strong>{deletingTx.code} - {deletingTx.productName}</strong> (จำนวน {deletingTx.quantity}) ออกจากระบบ?
              </p>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-1 text-amber-900">
                <p className="font-bold">การคืนยอดสต็อกคลัง:</p>
                <p>ระบบจะทำการคำนวณและปรับยอดคงเหลือพัสดุในคลังกลับคืนให้อัตโนมัติ ({deletingTx.type === 'INTAKE' ? `หักออก -${deletingTx.quantity}` : `บวกคืน +${deletingTx.quantity}`})</p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl font-semibold transition-all cursor-pointer text-sm"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold shadow-md shadow-rose-100 hover:shadow-lg transition-all cursor-pointer text-sm"
                >
                  ยืนยันลบรายการ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
