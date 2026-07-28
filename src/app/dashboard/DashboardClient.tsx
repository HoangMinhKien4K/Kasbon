'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  Users,
  Wallet,
  ArrowLeft,
  ChevronRight,
  BadgeCheck,
  Clock,
  Banknote,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { displayUsdc, formatDateTime, truncateAddr } from '@/lib/utils';
import { MainnetDrawAction } from './MainnetDrawAction';

type Employer = {
  id: string;
  name: string;
  stellarAddress: string;
  poolBalanceUsdc: string;
  dailyRateUsdc: string;
  createdAt: Date | string;
};

type Worker = {
  id: string;
  employerId: string;
  name: string;
  stellarAddress: string;
  daysWorked: number;
  totalEarnedUsdc: string;
  totalPulledUsdc: string;
  availableUsdc: string;
  createdAt: Date | string;
};

type Advance = {
  id: string;
  workerId: string;
  amountUsdc: string;
  status: string;
  stellarTxHash: string | null;
  cashoutRef: string | null;
  createdAt: Date | string;
};

type WorkerDetail = Worker & { advances: Advance[] };

type EwaEvent = {
  id: string;
  workerId: string | null;
  eventType: string;
  amountUsdc: string | null;
  payloadJson: string | null;
  createdAt: Date | string;
};

type SseMessage =
  | { type: 'history'; events: EwaEvent[] }
  | { type: string; workerId?: string; workerName?: string; amountUsdc?: string; timestamp?: string };

type PullModalState = { worker: Worker } | null;
type CashoutModalState = { advance: Advance; workerName: string } | null;

export function DashboardClient({ initialEmployers }: { initialEmployers: Employer[] }) {
  const [employers] = useState<Employer[]>(initialEmployers);
  const [selectedEmployer, setSelectedEmployer] = useState<Employer | null>(
    initialEmployers[0] ?? null,
  );
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [selectedWorker, setSelectedWorker] = useState<WorkerDetail | null>(null);
  const [loadingWorkers, setLoadingWorkers] = useState(false);
  const [loadingWorkerDetail, setLoadingWorkerDetail] = useState(false);
  const [pullModal, setPullModal] = useState<PullModalState>(null);
  const [cashoutModal, setCashoutModal] = useState<CashoutModalState>(null);
  const [pullAmount, setPullAmount] = useState(0);
  const [events, setEvents] = useState<EwaEvent[]>([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const sseRef = useRef<EventSource | null>(null);

  // Load workers when employer selected
  useEffect(() => {
    if (!selectedEmployer) return;
    setLoadingWorkers(true);
    setSelectedWorker(null);
    fetch(`/api/employers/${selectedEmployer.id}/workers`)
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setWorkers(json.data);
      })
      .finally(() => setLoadingWorkers(false));
  }, [selectedEmployer]);

  // SSE connection
  useEffect(() => {
    const es = new EventSource('/api/events/stream');
    sseRef.current = es;
    es.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data) as SseMessage;
        if (msg.type === 'history') {
          setEvents((msg as { type: 'history'; events: EwaEvent[] }).events.slice(0, 10));
        } else {
          const syntheticEvent: EwaEvent = {
            id: Math.random().toString(),
            workerId: (msg as { workerId?: string }).workerId ?? null,
            eventType: msg.type,
            amountUsdc: (msg as { amountUsdc?: string }).amountUsdc ?? null,
            payloadJson: null,
            createdAt: (msg as { timestamp?: string }).timestamp ?? new Date().toISOString(),
          };
          setEvents((prev) => [syntheticEvent, ...prev].slice(0, 10));
        }
      } catch {
        // ignore parse errors
      }
    };
    return () => es.close();
  }, []);

  const loadWorkerDetail = useCallback(async (worker: Worker) => {
    setLoadingWorkerDetail(true);
    try {
      const res = await fetch(`/api/workers/${worker.id}`);
      const json = await res.json();
      if (json.ok) setSelectedWorker(json.data);
    } finally {
      setLoadingWorkerDetail(false);
    }
  }, []);

  const handlePullConfirm = async () => {
    if (!pullModal || pullAmount <= 0) return;
    setActionLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/workers/${pullModal.worker.id}/pull`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount_usdc: pullAmount.toString() }),
      });
      const json = await res.json();
      if (!json.ok) {
        setErrorMsg(json.error?.message ?? 'Error pulling advance');
        return;
      }
      setSuccessMsg(
        `Kasbon ${displayUsdc(pullAmount.toString())} USDC berhasil! TX: ${json.data.stellarTxHash?.slice(0, 12)}...`,
      );
      setPullModal(null);
      // Refresh workers
      if (selectedEmployer) {
        const r = await fetch(`/api/employers/${selectedEmployer.id}/workers`);
        const j = await r.json();
        if (j.ok) setWorkers(j.data);
      }
      // Refresh selected worker
      if (selectedWorker) {
        await loadWorkerDetail(selectedWorker);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleCashout = async () => {
    if (!cashoutModal) return;
    setActionLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/advances/${cashoutModal.advance.id}/cashout`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!json.ok) {
        setErrorMsg(json.error?.message ?? 'Error cashing out');
        return;
      }
      setSuccessMsg(`Cashout berhasil! Kode MoneyGram: ${json.data.cashoutRef}`);
      setCashoutModal(null);
      if (selectedWorker) await loadWorkerDetail(selectedWorker);
    } finally {
      setActionLoading(false);
    }
  };

  const statusBadge = (status: string) => {
    if (status === 'cashed_out')
      return (
        <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-semibold px-2 py-0.5 rounded-full">
          <BadgeCheck className="w-3 h-3" />
          Cair
        </span>
      );
    if (status === 'released')
      return (
        <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-xs font-semibold px-2 py-0.5 rounded-full">
          <Clock className="w-3 h-3" />
          Dirilis
        </span>
      );
    return (
      <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 text-xs font-semibold px-2 py-0.5 rounded-full">
        <Clock className="w-3 h-3" />
        Pending
      </span>
    );
  };

  const eventIcon = (type: string) => {
    if (type === 'WageAccrued') return <TrendingUp className="w-4 h-4 text-green-500" />;
    if (type === 'AdvancePulled') return <Banknote className="w-4 h-4 text-amber-500" />;
    if (type === 'CashedOut') return <BadgeCheck className="w-4 h-4 text-blue-500" />;
    return <Clock className="w-4 h-4 text-gray-400" />;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-amber-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-600 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-heading text-xl font-bold text-gray-900">Kasbon</h1>
                <p className="text-xs text-gray-500">Draw your earned wages. No payday loans.</p>
              </div>
            </div>
            <Link href="/">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4" />
                Beranda
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Success / Error toasts */}
      {successMsg && (
        <div className="fixed top-4 right-4 z-50 bg-green-600 text-white rounded-xl px-5 py-3 shadow-lg flex items-center gap-3 max-w-sm">
          <BadgeCheck className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm font-medium">{successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} className="ml-auto">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {errorMsg && (
        <div className="fixed top-4 right-4 z-50 bg-red-600 text-white rounded-xl px-5 py-3 shadow-lg flex items-center gap-3 max-w-sm">
          <X className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm font-medium">{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="ml-auto">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Two-panel layout */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* LEFT PANEL: Employer Pool Table */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl border border-amber-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-amber-50">
                <h2 className="font-heading font-semibold text-gray-900 flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-amber-600" />
                  Pool Employer
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">Pilih perusahaan untuk lihat karyawan</p>
              </div>

              <div className="divide-y divide-gray-50">
                {employers.map((emp) => (
                  <button
                    key={emp.id}
                    onClick={() => setSelectedEmployer(emp)}
                    className={`w-full text-left px-5 py-4 hover:bg-amber-50 transition-colors ${
                      selectedEmployer?.id === emp.id ? 'bg-amber-50 border-l-4 border-amber-600' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-heading font-semibold text-gray-900 truncate">{emp.name}</p>
                        <p className="text-xs text-gray-500 font-mono mt-0.5">
                          {truncateAddr(emp.stellarAddress)}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0 mt-1" />
                    </div>
                    <div className="flex items-center gap-4 mt-2">
                      <div>
                        <p className="text-xs text-gray-500">Pool Balance</p>
                        <p className="text-sm font-bold text-amber-600">
                          {displayUsdc(emp.poolBalanceUsdc)} USDC
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Daily Rate</p>
                        <p className="text-sm font-bold text-gray-700">
                          {displayUsdc(emp.dailyRateUsdc)} USDC
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
                {employers.length === 0 && (
                  <div className="px-5 py-12 text-center text-gray-400">
                    <Wallet className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">Belum ada employer. Jalankan seed script.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Live Event Feed */}
            <div className="mt-6 bg-white rounded-xl border border-amber-100 shadow-sm overflow-hidden" id="event-feed">
              <div className="px-5 py-4 border-b border-amber-50">
                <h2 className="font-heading font-semibold text-gray-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-amber-600" />
                  Live Event Feed
                  <span className="ml-auto inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-xs text-green-600 font-normal">Live</span>
                  </span>
                </h2>
              </div>
              <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
                {events.length === 0 && (
                  <div className="px-5 py-6 text-center text-gray-400 text-sm">
                    Belum ada event. Lakukan aksi di dashboard.
                  </div>
                )}
                {events.map((ev, i) => (
                  <div key={`${ev.id}-${i}`} className="px-5 py-3 flex items-start gap-3">
                    <div className="mt-0.5">{eventIcon(ev.eventType)}</div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-800">{ev.eventType}</p>
                      {ev.amountUsdc && (
                        <p className="text-xs text-amber-600 font-mono">
                          {displayUsdc(ev.amountUsdc)} USDC
                        </p>
                      )}
                      <p className="text-xs text-gray-400">
                        {formatDateTime(ev.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: Worker Accrual Cards + Detail */}
          <div className="lg:col-span-3">
            {!selectedEmployer ? (
              <div className="bg-white rounded-xl border border-dashed border-amber-200 p-12 text-center">
                <Users className="w-12 h-12 text-amber-300 mx-auto mb-3" />
                <p className="font-heading font-medium text-gray-600">Pilih employer di kiri</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="font-heading font-semibold text-gray-900">
                      {selectedEmployer.name}
                    </h2>
                    <p className="text-xs text-gray-500">
                      {workers.length} karyawan terdaftar
                    </p>
                  </div>
                </div>

                {loadingWorkers ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="bg-white rounded-xl border border-amber-100 p-5 animate-pulse">
                        <div className="h-4 bg-gray-100 rounded w-1/3 mb-3" />
                        <div className="h-3 bg-gray-100 rounded w-2/3" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {workers.map((worker) => {
                      const earned = BigInt(worker.totalEarnedUsdc);
                      const available = BigInt(worker.availableUsdc);
                      const pct = earned > 0n ? Number((available * 100n) / earned) : 0;
                      const accrualPct = Math.min(100, (worker.daysWorked / 30) * 100);

                      return (
                        <div
                          key={worker.id}
                          className={`bg-white rounded-xl border shadow-sm overflow-hidden cursor-pointer hover:border-amber-300 transition-colors ${
                            selectedWorker?.id === worker.id
                              ? 'border-amber-400 ring-2 ring-amber-100'
                              : 'border-amber-100'
                          }`}
                          onClick={() => loadWorkerDetail(worker)}
                        >
                          <div className="p-5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="font-heading font-semibold text-gray-900">
                                  {worker.name}
                                </p>
                                <p className="text-xs text-gray-400 font-mono mt-0.5">
                                  {truncateAddr(worker.stellarAddress)}
                                </p>
                              </div>
                              <Button
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (BigInt(worker.availableUsdc) > 0n) {
                                    setPullAmount(Number(BigInt(worker.availableUsdc) / 2n));
                                    setPullModal({ worker });
                                  }
                                }}
                                disabled={BigInt(worker.availableUsdc) <= 0n}
                              >
                                Demo only · Tarik Kasbon
                              </Button>
                            </div>

                            {/* Accrual progress */}
                            <div className="mt-4">
                              <div className="flex justify-between text-xs text-gray-500 mb-1">
                                <span>Hari kerja: {worker.daysWorked}/30</span>
                                <span className="font-semibold text-amber-600">
                                  {displayUsdc(worker.totalEarnedUsdc)} USDC earned
                                </span>
                              </div>
                              <div className="h-2 bg-amber-50 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-amber-400 rounded-full transition-all"
                                  style={{ width: `${accrualPct}%` }}
                                />
                              </div>
                            </div>

                            {/* Available */}
                            <div className="mt-3 flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div>
                                  <p className="text-xs text-gray-400">Tersedia (67%)</p>
                                  <p className="text-base font-bold text-amber-600">
                                    {displayUsdc(worker.availableUsdc)} USDC
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs text-gray-400">Sudah ditarik</p>
                                  <p className="text-base font-bold text-gray-700">
                                    {displayUsdc(worker.totalPulledUsdc)} USDC
                                  </p>
                                </div>
                              </div>
                              <div
                                className="text-xs text-gray-400"
                                title="Available as % of earned"
                              >
                                {pct}% avail
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {workers.length === 0 && (
                      <div className="bg-white rounded-xl border border-dashed border-amber-200 p-12 text-center">
                        <Users className="w-12 h-12 text-amber-300 mx-auto mb-3" />
                        <p className="font-heading font-medium text-gray-600">
                          Belum ada karyawan
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Worker detail / advance history */}
                {selectedWorker && (
                  <div className="mt-6 bg-white rounded-xl border border-amber-100 shadow-sm overflow-hidden">
                    <div className="px-5 py-4 border-b border-amber-50 flex items-center justify-between">
                      <h3 className="font-heading font-semibold text-gray-900 flex items-center gap-2">
                        <Banknote className="w-4 h-4 text-amber-600" />
                        Riwayat Kasbon — {selectedWorker.name}
                      </h3>
                      {loadingWorkerDetail && (
                        <span className="text-xs text-gray-400 animate-pulse">Memuat...</span>
                      )}
                    </div>
                    <div className="divide-y divide-gray-50">
                      {selectedWorker.advances.length === 0 && (
                        <div className="px-5 py-8 text-center text-gray-400 text-sm">
                          Belum ada kasbon yang ditarik.
                        </div>
                      )}
                      {selectedWorker.advances.map((adv) => (
                        <div key={adv.id} className="px-5 py-4 flex items-center gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-gray-900">
                                {displayUsdc(adv.amountUsdc)} USDC
                              </p>
                              {statusBadge(adv.status)}
                            </div>
                            {adv.stellarTxHash && (
                              <p className="text-xs text-gray-400 font-mono mt-0.5">
                                TX: {adv.stellarTxHash.slice(0, 16)}...
                              </p>
                            )}
                            {adv.cashoutRef && (
                              <p className="text-xs text-green-600 font-semibold mt-0.5">
                                MoneyGram: {adv.cashoutRef}
                              </p>
                            )}
                            <p className="text-xs text-gray-400">{formatDateTime(adv.createdAt)}</p>
                          </div>
                          {adv.status === 'released' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setCashoutModal({ advance: adv, workerName: selectedWorker.name })
                              }
                            >
                              Cairkan
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="p-4"><MainnetDrawAction workerAddress={selectedWorker.stellarAddress} /></div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Pull Advance Modal */}
      {pullModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-bold text-gray-900 text-lg">Tarik Kasbon</h3>
              <button onClick={() => setPullModal(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-amber-50 rounded-xl p-4 mb-5">
              <p className="text-sm font-semibold text-amber-800 mb-1">
                Simulasi Soroban SAC
              </p>
              <p className="text-xs text-amber-700">
                Transfer USDC dari employer pool ke worker address via Stellar Asset Contract.
                DEMO mode — tidak ada transaksi nyata.
              </p>
            </div>

            <div className="mb-5">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Karyawan</span>
                <span className="font-semibold text-gray-900">{pullModal.worker.name}</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Tersedia</span>
                <span className="font-bold text-amber-600">
                  {displayUsdc(pullModal.worker.availableUsdc)} USDC
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Jumlah Tarik</span>
                <span className="font-bold text-gray-900">
                  {displayUsdc(pullAmount.toString())} USDC
                </span>
              </div>
            </div>

            {/* Slider */}
            <div className="mb-6">
              <input
                type="range"
                min={0}
                max={Number(pullModal.worker.availableUsdc)}
                step={1000000}
                value={pullAmount}
                onChange={(e) => setPullAmount(Number(e.target.value))}
                className="w-full accent-amber-600"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>0 USDC</span>
                <span>{displayUsdc(pullModal.worker.availableUsdc)} USDC</span>
              </div>
            </div>

            {errorMsg && (
              <div className="mb-4 bg-red-50 text-red-700 text-sm rounded-lg px-4 py-3">
                {errorMsg}
              </div>
            )}

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setPullModal(null)}
                disabled={actionLoading}
              >
                Batal
              </Button>
              <Button
                className="flex-1"
                onClick={handlePullConfirm}
                disabled={actionLoading || pullAmount <= 0}
              >
                {actionLoading ? 'Memproses...' : 'Konfirmasi Kasbon'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Cashout Modal */}
      {cashoutModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-bold text-gray-900 text-lg">
                Cairkan via MoneyGram
              </h3>
              <button
                onClick={() => setCashoutModal(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-blue-50 rounded-xl p-4 mb-5">
              <p className="text-sm font-semibold text-blue-800 mb-1">
                Simulasi SEP-24 Off-ramp
              </p>
              <p className="text-xs text-blue-700">
                USDC akan ditukarkan ke Rupiah dan bisa diambil tunai di gerai MoneyGram terdekat.
                DEMO mode.
              </p>
            </div>

            <div className="mb-5">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Karyawan</span>
                <span className="font-semibold text-gray-900">{cashoutModal.workerName}</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Jumlah</span>
                <span className="font-bold text-amber-600">
                  {displayUsdc(cashoutModal.advance.amountUsdc)} USDC
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Estimasi Rupiah</span>
                <span className="font-bold text-gray-900">
                  Rp
                  {(
                    Number(displayUsdc(cashoutModal.advance.amountUsdc).replace(' USDC', '')) *
                    16000
                  ).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div className="mb-4 bg-red-50 text-red-700 text-sm rounded-lg px-4 py-3">
                {errorMsg}
              </div>
            )}

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setCashoutModal(null)}
                disabled={actionLoading}
              >
                Batal
              </Button>
              <Button
                className="flex-1"
                onClick={handleCashout}
                disabled={actionLoading}
              >
                {actionLoading ? 'Memproses...' : 'Cairkan Sekarang'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
