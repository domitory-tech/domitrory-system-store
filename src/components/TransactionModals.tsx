/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Plus, 
  Minus, 
  ArrowUpRight, 
  ArrowDownRight, 
  Package, 
  AlertCircle, 
  AlertTriangle, 
  Check, 
  Building, 
  UserCheck, 
  FileText, 
  MessageSquare,
  Sparkles
} from 'lucide-react';
import { Product, User } from '../types';

export interface IntakeModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onConfirm: (data: {
    code: string;
    name: string;
    category: string;
    quantity: number;
    minStock: number;
    unit: string;
    imageBase64?: string;
    note?: string;
    building?: string;
    location?: string;
  }) => void;
}

export function ProductIntakeModal({
  product,
  isOpen,
  onClose,
  currentUser,
  onConfirm
}: IntakeModalProps) {
  const [quantity, setQuantity] = useState<number | ''>(1);
  const [minStock, setMinStock] = useState<number>(5);
  const [note, setNote] = useState<string>('นำเข้าพัสดุผ่านหน้าทะเบียนคลัง');

  useEffect(() => {
    if (product) {
      setQuantity(1);
      setMinStock(product.minStock ?? 5);
      setNote('นำเข้าพัสดุผ่านหน้าทะเบียนคลัง');
    }
  }, [product]);

  if (!isOpen || !product) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      alert('กรุณาระบุจำนวนที่ต้องการนำเข้าให้มากกว่า 0');
      return;
    }

    onConfirm({
      code: product.code,
      name: product.name,
      category: product.category,
      quantity: qty,
      minStock: Number(minStock) || 0,
      unit: product.unit,
      imageBase64: product.imageUrl,
      note: note.trim() || 'นำเข้าพัสดุเพิ่มเข้าคลัง',
      building: product.building,
      location: product.location
    });
    onClose();
  };

  const calculatedNewTotal = (product.quantity || 0) + (Number(quantity) || 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-scale-up my-auto">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/20 rounded-xl">
              <ArrowDownRight className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base leading-tight">นำเข้าพัสดุเพิ่มเข้าคลัง</h3>
              <p className="text-[11px] text-emerald-100">บันทึกรับเข้าพัสดุอุปกรณ์และเพิ่มยอดคงเหลือ</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Product Info Card Summary */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3.5">
            <div className="w-14 h-14 bg-white rounded-lg border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Package className="h-6 w-6 text-slate-400" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="px-1.5 py-0.5 bg-emerald-50 border border-emerald-100 text-emerald-700 font-mono text-[10px] font-bold rounded">
                  {product.code}
                </span>
                <span className="text-[11px] text-slate-500 truncate">
                  {product.category}
                </span>
              </div>
              <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                {product.name}
              </h4>
              <div className="flex items-center gap-3 text-[11px] text-slate-600 mt-1">
                <span>คงเหลือปัจจุบัน: <strong className="text-slate-900 font-extrabold">{product.quantity} {product.unit}</strong></span>
                {(product.building || product.location) && (
                  <span className="text-slate-400">| 📍 {product.building || ''} {product.location || ''}</span>
                )}
              </div>
            </div>
          </div>

          {/* Quantity Input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              จำนวนที่ต้องการนำเข้า ({product.unit}) <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity(prev => Math.max(1, (Number(prev) || 1) - 1))}
                className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer transition-colors"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                type="number"
                required
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value !== '' ? Number(e.target.value) : '')}
                className="flex-1 px-4 py-2.5 bg-slate-50 border-2 border-emerald-500/40 rounded-xl text-center text-base font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                placeholder="ระบุจำนวนนำเข้า..."
              />
              <button
                type="button"
                onClick={() => setQuantity(prev => (Number(prev) || 0) + 1)}
                className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer transition-colors"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Quick Selection Buttons */}
            <div className="flex items-center gap-1.5 pt-1 text-[11px]">
              <span className="text-slate-400 font-medium">เพิ่มด่วน:</span>
              {[1, 5, 10, 20, 50, 100].map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setQuantity(val)}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 rounded-md font-semibold transition-colors cursor-pointer"
                >
                  +{val}
                </button>
              ))}
            </div>
          </div>

          {/* Real-time Math Summary Preview */}
          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
            <div className="text-emerald-900">
              <span className="text-[11px] block text-emerald-600">คำนวณยอดสต็อก:</span>
              <strong>{product.quantity}</strong> + <strong>{Number(quantity) || 0}</strong>
            </div>
            <div className="text-right">
              <span className="text-[11px] block text-emerald-600 font-medium">ยอดคงเหลือใหม่หลังนำเข้า</span>
              <span className="text-base font-extrabold text-emerald-700">
                {calculatedNewTotal} {product.unit}
              </span>
            </div>
          </div>

          {/* Min Stock Setting (Optional Update) */}
          {(currentUser.role === 'Admin' || currentUser.role === 'Staff') && (
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                จุดแจ้งเตือนสต็อกขั้นต่ำ ({product.unit})
              </label>
              <input
                type="number"
                min="0"
                value={minStock}
                onChange={(e) => setMinStock(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                placeholder="เตือนเมื่อเหลือเท่ากับหรือน้อยกว่า..."
              />
            </div>
          )}

          {/* Note / Reference */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              หมายเหตุ / เอกสารอ้างอิง
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น ใบส่งของเลขที่..., ซื้อเพิ่มจากร้าน..., บริจาค"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          {/* Operator Footer */}
          <div className="p-2.5 bg-slate-50 rounded-xl text-[11px] text-slate-500 flex items-center justify-between">
            <span>ผู้บันทึกรายการ:</span>
            <strong className="text-slate-800 font-semibold">{currentUser.fullName} ({currentUser.role})</strong>
          </div>

          {/* Buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
            >
              <Check className="h-4 w-4" />
              <span>ยืนยันนำเข้าพัสดุ (+{Number(quantity) || 0} {product.unit})</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export interface WithdrawModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onConfirm: (data: {
    code: string;
    quantity: number;
    recipient: string;
    note?: string;
    operator?: string;
  }) => void;
}

export function ProductWithdrawModal({
  product,
  isOpen,
  onClose,
  currentUser,
  onConfirm
}: WithdrawModalProps) {
  const [quantity, setQuantity] = useState<number | ''>(1);
  const [recipient, setRecipient] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [operator, setOperator] = useState<string>(currentUser?.fullName || '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (product) {
      setQuantity(product.quantity > 0 ? 1 : 0);
      setRecipient('');
      setNote('');
      setOperator(currentUser?.fullName || '');
      setErrorMsg(null);
    }
  }, [product, currentUser]);

  if (!isOpen || !product) return null;

  const handleQuantityChange = (val: number | '') => {
    setErrorMsg(null);
    if (val === '') {
      setQuantity('');
      return;
    }
    const num = Number(val);
    if (num > product.quantity) {
      setQuantity(product.quantity);
      setErrorMsg(`จำนวนเบิกจ่ายต้องไม่เกินจำนวนคงเหลือในสโตร์ (${product.quantity} ${product.unit})`);
    } else {
      setQuantity(Math.max(1, num));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      setErrorMsg('กรุณาระบุจำนวนที่ต้องการเบิกให้มากกว่า 0');
      return;
    }

    if (qty > product.quantity) {
      setErrorMsg(`จำนวนที่เบิก (${qty} ${product.unit}) เกินจำนวนคงเหลือในสต็อก (${product.quantity} ${product.unit})`);
      return;
    }

    if (!recipient.trim()) {
      setErrorMsg('กรุณากรอกชื่อผู้ขอเบิก / แผนก / ห้องพัก');
      return;
    }

    onConfirm({
      code: product.code,
      quantity: qty,
      recipient: recipient.trim(),
      note: note.trim() || undefined,
      operator: operator.trim() || currentUser.fullName
    });
    onClose();
  };

  const remainingAfter = Math.max(0, (product.quantity || 0) - (Number(quantity) || 0));

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-scale-up my-auto">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-amber-600 to-orange-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/20 rounded-xl">
              <ArrowUpRight className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base leading-tight">เบิกจ่ายพัสดุอุปกรณ์</h3>
              <p className="text-[11px] text-amber-100">บันทึกตัดสต็อกและส่งมอบพัสดุจากคลัง</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Product Info Card Summary */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3.5">
            <div className="w-14 h-14 bg-white rounded-lg border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Package className="h-6 w-6 text-slate-400" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="px-1.5 py-0.5 bg-amber-50 border border-amber-200 text-amber-800 font-mono text-[10px] font-bold rounded">
                  {product.code}
                </span>
                <span className="text-[11px] text-slate-500 truncate">
                  {product.category}
                </span>
              </div>
              <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                {product.name}
              </h4>
              <div className="flex items-center gap-3 text-[11px] text-slate-600 mt-1">
                <span>คงเหลือในสโตร์: <strong className={product.quantity === 0 ? 'text-rose-600 font-extrabold' : 'text-slate-900 font-extrabold'}>{product.quantity} {product.unit}</strong></span>
                {(product.building || product.location) && (
                  <span className="text-slate-400">| 📍 {product.building || ''} {product.location || ''}</span>
                )}
              </div>
            </div>
          </div>

          {/* Out of Stock Warning */}
          {product.quantity === 0 ? (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-center space-y-1.5">
              <AlertCircle className="h-6 w-6 text-rose-500 mx-auto" />
              <p className="text-xs font-bold text-rose-800">พัสดุรายการนี้หมดคลัง ไม่สามารถทำรายการเบิกได้</p>
              <p className="text-[11px] text-rose-600">กรุณาทำรายการนำเข้าพัสดุเพื่อเพิ่มยอดคงเหลือก่อนเบิก</p>
            </div>
          ) : (
            <>
              {/* Validation Warning Alert if input exceeds stock */}
              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-2 text-xs font-bold">
                  <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Quantity Input with Strict Limits */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">
                    จำนวนที่ต้องการเบิก ({product.unit}) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-500">
                    เบิกได้สูงสุด: <strong className="text-amber-700">{product.quantity} {product.unit}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(Math.max(1, (Number(quantity) || 1) - 1))}
                    className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer transition-colors"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    required
                    min="1"
                    max={product.quantity}
                    value={quantity}
                    onChange={(e) => handleQuantityChange(e.target.value !== '' ? Number(e.target.value) : '')}
                    className="flex-1 px-4 py-2.5 bg-slate-50 border-2 border-amber-500/40 rounded-xl text-center text-base font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                    placeholder="ระบุจำนวนเบิก..."
                  />
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(Math.min(product.quantity, (Number(quantity) || 0) + 1))}
                    className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {/* Quick Selection Buttons */}
                <div className="flex items-center justify-between pt-1 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 font-medium">เบิกด่วน:</span>
                    {[1, 2, 5].filter(v => v <= product.quantity).map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handleQuantityChange(val)}
                        className="px-2 py-0.5 bg-slate-100 hover:bg-amber-50 hover:text-amber-700 text-slate-600 rounded-md font-semibold transition-colors cursor-pointer"
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(product.quantity)}
                    className="px-2.5 py-0.5 bg-amber-50 text-amber-800 font-bold rounded-md hover:bg-amber-100 transition-colors cursor-pointer"
                  >
                    เบิกทั้งหมด ({product.quantity})
                  </button>
                </div>
              </div>

              {/* Real-time Math Summary Preview */}
              <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl flex items-center justify-between text-xs">
                <div className="text-amber-950">
                  <span className="text-[11px] block text-amber-700">คำนวณยอดสต็อก:</span>
                  <strong>{product.quantity}</strong> - <strong>{Number(quantity) || 0}</strong>
                </div>
                <div className="text-right">
                  <span className="text-[11px] block text-amber-700 font-medium">ยอดคงเหลือหลังเบิก</span>
                  <span className={`text-base font-extrabold ${remainingAfter <= product.minStock ? 'text-rose-600' : 'text-slate-900'}`}>
                    {remainingAfter} {product.unit}
                  </span>
                  {remainingAfter <= product.minStock && (
                    <span className="text-[10px] block text-rose-500 font-semibold mt-0.5">⚠️ จะต่ำกว่าจุดแจ้งเตือนขั้นต่ำ</span>
                  )}
                </div>
              </div>

              {/* Recipient Input */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  ผู้ขอเบิก / แผนก / ห้องพัก <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="เช่น อ.สมชาย (หอพักชาย 1), ช่างประจำอาคาร, ห้อง 304"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              {/* Purpose / Note */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  วัตถุประสงค์ / หมายเหตุการเบิก
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="เช่น ซ่อมก๊อกน้ำห้องน้ำรวมชั้น 2, เตรียมงานกิจกรรมหอพัก"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              {/* Operator */}
              <div className="p-2.5 bg-slate-50 rounded-xl text-[11px] text-slate-500 flex items-center justify-between">
                <span>ผู้บันทึกรายการ:</span>
                <strong className="text-slate-800 font-semibold">{currentUser.fullName} ({currentUser.role})</strong>
              </div>
            </>
          )}

          {/* Buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            {product.quantity > 0 && (
              <button
                type="submit"
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-600/20 transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
              >
                <Check className="h-4 w-4" />
                <span>ยืนยันการเบิกจ่าย (-{Number(quantity) || 0} {product.unit})</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
