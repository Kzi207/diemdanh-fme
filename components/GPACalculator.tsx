/**
 * GPA Calculator Component Demo
 * Component React để tính và hiển thị GPA
 */

import React, { useState } from 'react';
import { 
  Calculator, 
  TrendingUp, 
  Award, 
  BookOpen,
  Info
} from 'lucide-react';
import {
  calculateSubjectScore,
  getLetterGrade,
  getGPAPoint,
  scoreToGPA,
  getAcademicRank,
  getRankColor,
  isValidScore,
  isValidWeight,
  GPA_CONFIG
} from '../services/gpa';

interface GPACalculatorProps {
  className?: string;
}

const GPACalculator: React.FC<GPACalculatorProps> = ({ className = '' }) => {
  const [midterm, setMidterm] = useState<string>('8.0');
  const [final, setFinal] = useState<string>('8.5');
  const [midtermWeight, setMidtermWeight] = useState<string>('40');
  const [finalWeight, setFinalWeight] = useState<string>('60');
  const [credits, setCredits] = useState<string>('3');

  // Tính toán
  const midtermNum = parseFloat(midterm) || 0;
  const finalNum = parseFloat(final) || 0;
  const midWeightNum = (parseFloat(midtermWeight) || 0) / 100;
  const finalWeightNum = (parseFloat(finalWeight) || 0) / 100;
  const creditsNum = parseInt(credits) || 0;

  let averageScore = 0;
  let letterGrade = '-';
  let gpaPoint = 0;
  let isValid = false;

  if (
    isValidScore(midtermNum) && 
    isValidScore(finalNum) && 
    isValidWeight(midWeightNum, finalWeightNum)
  ) {
    averageScore = calculateSubjectScore(midtermNum, finalNum, midWeightNum, finalWeightNum);
    letterGrade = getLetterGrade(averageScore);
    gpaPoint = scoreToGPA(averageScore);
    isValid = true;
  }

  return (
    <div className={`bg-white rounded-2xl shadow-lg p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6 pb-4 border-b-2 border-emerald-100">
        <div className="p-3 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl">
          <Calculator className="text-white" size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Máy Tính GPA</h2>
          <p className="text-sm text-gray-500">Tính điểm trung bình và GPA theo quy định</p>
        </div>
      </div>

      {/* Input Form */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Điểm giữa kỳ */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Điểm Giữa Kỳ (0-10)
          </label>
          <input
            type="number"
            min="0"
            max="10"
            step="0.1"
            value={midterm}
            onChange={(e) => setMidterm(e.target.value)}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all"
            placeholder="8.0"
          />
        </div>

        {/* Điểm cuối kỳ */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Điểm Cuối Kỳ (0-10)
          </label>
          <input
            type="number"
            min="0"
            max="10"
            step="0.1"
            value={final}
            onChange={(e) => setFinal(e.target.value)}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all"
            placeholder="8.5"
          />
        </div>

        {/* Trọng số giữa kỳ */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Trọng Số GK (%)
          </label>
          <input
            type="number"
            min="0"
            max="100"
            value={midtermWeight}
            onChange={(e) => setMidtermWeight(e.target.value)}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all"
            placeholder="40"
          />
        </div>

        {/* Trọng số cuối kỳ */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Trọng Số CK (%)
          </label>
          <input
            type="number"
            min="0"
            max="100"
            value={finalWeight}
            onChange={(e) => setFinalWeight(e.target.value)}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all"
            placeholder="60"
          />
        </div>

        {/* Số tín chỉ */}
        <div className="md:col-span-2">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Số Tín Chỉ
          </label>
          <input
            type="number"
            min="1"
            max="10"
            value={credits}
            onChange={(e) => setCredits(e.target.value)}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all"
            placeholder="3"
          />
        </div>
      </div>

      {/* Validation Warning */}
      {!isValid && (
        <div className="mb-6 p-4 bg-amber-50 border-l-4 border-amber-500 rounded-lg flex items-start gap-3">
          <Info className="text-amber-600 flex-shrink-0 mt-0.5" size={20} />
          <div className="text-sm text-amber-800">
            <strong>Lưu ý:</strong> Tổng trọng số phải bằng 100% và điểm số phải trong khoảng 0-10.
          </div>
        </div>
      )}

      {/* Results */}
      {isValid && (
        <div className="space-y-4">
          {/* Điểm trung bình */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500 rounded-lg">
                  <TrendingUp className="text-white" size={20} />
                </div>
                <div>
                  <div className="text-sm text-blue-600 font-semibold">Điểm Trung Bình</div>
                  <div className="text-3xl font-black text-blue-900">{averageScore.toFixed(2)}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-500">Thang điểm 10</div>
                <div className="text-xs text-gray-400 mt-1">
                  ({midtermNum} × {(midWeightNum * 100).toFixed(0)}%) + ({finalNum} × {(finalWeightNum * 100).toFixed(0)}%)
                </div>
              </div>
            </div>
          </div>

          {/* Điểm chữ và GPA */}
          <div className="grid grid-cols-2 gap-4">
            {/* Điểm chữ */}
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-purple-500 rounded-lg">
                  <BookOpen className="text-white" size={20} />
                </div>
                <div className="text-sm text-purple-600 font-semibold">Điểm Chữ</div>
              </div>
              <div className="text-4xl font-black text-purple-900">{letterGrade}</div>
            </div>

            {/* GPA điểm */}
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-emerald-500 rounded-lg">
                  <Award className="text-white" size={20} />
                </div>
                <div className="text-sm text-emerald-600 font-semibold">GPA Điểm</div>
              </div>
              <div className="text-4xl font-black text-emerald-900">{gpaPoint.toFixed(1)}</div>
              <div className="text-xs text-gray-500 mt-1">Scale 4.0</div>
            </div>
          </div>

          {/* Thông tin thêm */}
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Số tín chỉ:</span>
                <span className="ml-2 font-semibold text-gray-800">{creditsNum}</span>
              </div>
              <div>
                <span className="text-gray-500">Tích lũy GPA:</span>
                <span className="ml-2 font-semibold text-gray-800">{(gpaPoint * creditsNum).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bảng quy đổi tham khảo */}
      <div className="mt-8 pt-6 border-t-2 border-gray-100">
        <h3 className="text-sm font-bold text-gray-700 mb-3">📊 Bảng Quy Đổi Tham Khảo</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
          {Object.entries(GPA_CONFIG.GRADE_THRESHOLDS).map(([grade, threshold]) => (
            <div key={grade} className="bg-gray-50 rounded-lg p-2 text-center">
              <div className="font-bold text-gray-800">{grade}</div>
              <div className="text-gray-500">
                {threshold === 0 ? '< 4.0' : `≥ ${threshold}`}
              </div>
              <div className="text-emerald-600 font-semibold mt-1">
                {GPA_CONFIG.GPA_POINTS[grade as keyof typeof GPA_CONFIG.GPA_POINTS]}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GPACalculator;
