'use client';

import dynamic from 'next/dynamic';

const MapDashboard = dynamic(() => import('@/components/MapDashboard'), {
  ssr: false,
});

export default function EmployeeMapPage() {
  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#d4af37] text-right">خريطة الشبكة</h1>
          <p className="text-xs text-gray-400 text-right mt-1">عرض وإدارة أبراج البث ومواقع المشتركين والأطباق اللاقطة</p>
        </div>
      </div>
      <div className="bg-[#111] border border-[#222] rounded-2xl overflow-hidden shadow-xl">
        <MapDashboard />
      </div>
    </div>
  );
}
