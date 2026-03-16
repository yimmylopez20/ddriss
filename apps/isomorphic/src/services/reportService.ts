import api from './api';

type MyAccount = {
  user: { name: string; handle: string; avatar?: string };
  role: string;
  warehouse: { name: string; municipality: string; branch_type: string };
  representative: { name: string; phone: string };
};

export const ReportService = {
  getMyReport: async (): Promise<MyAccount> => {
    try {
      const res = await api.get('/reports/me');
      const payload: any = res.data;

      const body = payload?.data ?? payload;

      if (body?.user) {
        body.user.avatar = body.user.avatar ?? '';
      }
      return body as MyAccount;
    } catch (err) {

      try {
        const axiosErr: any = err;
        const status = axiosErr?.response?.status;
        const url = axiosErr?.config?.url;
        const data = axiosErr?.response?.data;
        console.error('[ReportService] getMyReport failed', { status, url, data, message: axiosErr?.message });
      } catch (logErr) {
        console.error('[ReportService] getMyReport unexpected error', err);
      }
      throw err;
    }
  },

  getRequestPercentages: async (month: number, year: number): Promise<any> => {
    try {
      const today = new Date();
      const todayDay = today.getDate();
      const currentMonth = today.getMonth() + 1; 
      const currentYear = today.getFullYear();

      let effectiveMonth = month;
      let effectiveYear = year;

      if (todayDay >= 26 && month === currentMonth && year === currentYear) {
        if (month === 12) {
          effectiveMonth = 1;
          effectiveYear = year + 1;
        } else {
          effectiveMonth = month + 1;
        }
        try { console.log('[ReportService] getRequestPercentages: shifting request to next month', { requestedMonth: month, requestedYear: year, effectiveMonth, effectiveYear }); } catch (e) {}
      }

      const res = await api.get('/reports/request', { params: { month: effectiveMonth, year: effectiveYear } });
      const payload: any = res.data;
      const body = payload?.data ?? payload;
      return body;
    } catch (err) {
      try {
        const axiosErr: any = err;
        const status = axiosErr?.response?.status;
        const url = axiosErr?.config?.url;
        const data = axiosErr?.response?.data;
        console.error('[ReportService] getRequestPercentages failed', { status, url, data, message: axiosErr?.message });
      } catch (logErr) {
        console.error('[ReportService] getRequestPercentages unexpected error', err);
      }
      throw err;
    }
  },
  getTopSupplies: async (month: number, year: number): Promise<any> => {
    try {
      // If today is day 26 or later and caller requested the current month/year,
      // shift to the next month so the widget shows upcoming-month data.
      const today = new Date();
      const todayDay = today.getDate();
      const currentMonth = today.getMonth() + 1;
      const currentYear = today.getFullYear();

      let effectiveMonth = month;
      let effectiveYear = year;

      if (todayDay >= 26 && month === currentMonth && year === currentYear) {
        if (month === 12) {
          effectiveMonth = 1;
          effectiveYear = year + 1;
        } else {
          effectiveMonth = month + 1;
        }
        try { console.log('[ReportService] getTopSupplies: shifting request to next month', { requestedMonth: month, requestedYear: year, effectiveMonth, effectiveYear }); } catch (e) {}
      }

      const res = await api.get('/reports/supplies', { params: { month: effectiveMonth, year: effectiveYear } });
      const payload: any = res.data;
      const body = payload?.data ?? payload;
      return body;
    } catch (err) {
      try {
        const axiosErr: any = err;
        const status = axiosErr?.response?.status;
        const url = axiosErr?.config?.url;
        const data = axiosErr?.response?.data;
        console.error('[ReportService] getTopSupplies failed', { status, url, data, message: axiosErr?.message });
      } catch (logErr) {
        console.error('[ReportService] getTopSupplies unexpected error', err);
      }
      throw err;
    }
  },
  getLatestRequestsBySender: async (): Promise<any> => {
    try {
      const res = await api.get('/reports/list');
      const payload: any = res.data;
      const body = payload?.data ?? payload;
      return body;
    } catch (err) {
      try {
        const axiosErr: any = err;
        const status = axiosErr?.response?.status;
        const url = axiosErr?.config?.url;
        const data = axiosErr?.response?.data;
        console.error('[ReportService] getLatestRequestsBySender failed', { status, url, data, message: axiosErr?.message });
      } catch (logErr) {
        console.error('[ReportService] getLatestRequestsBySender unexpected error', err);
      }
      throw err;
    }
  },
  getSupplyMonthlyFlows: async (supply_id: number): Promise<any> => {
    try {
      const res = await api.get('/reports/monthly', { params: { supply_id } });
      const payload: any = res.data;
      const body = payload?.data ?? payload;
      return body;
    } catch (err) {
      try {
        const axiosErr: any = err;
        const status = axiosErr?.response?.status;
        const url = axiosErr?.config?.url;
        const data = axiosErr?.response?.data;
        console.error('[ReportService] getSupplyMonthlyFlows failed', { status, url, data, message: axiosErr?.message });
      } catch (logErr) {
        console.error('[ReportService] getSupplyMonthlyFlows unexpected error', err);
      }
      throw err;
    }
  },
};

export default ReportService;
