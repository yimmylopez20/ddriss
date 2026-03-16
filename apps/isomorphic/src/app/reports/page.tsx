'use client';

import WelcomeBanner from './my-account';
import Patients from './request';
import CashFlow from './averages';
import Department from './supplies';
import ProjectClientList from './list';

export default function DashboardPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <WelcomeBanner />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Patients />
          <CashFlow />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Department />
          <ProjectClientList />
        </div>
      </div>
    </div>
  );
}
