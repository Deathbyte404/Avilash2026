import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HardDrive,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  fetchBlobStorageUsage,
  getSessionFailedUploadCount,
  subscribeSessionFailedUploads,
  type BlobUsageResponse,
} from '../../lib/blobClient';
import {
  VERCEL_HOBBY_LIMITS,
  formatBytes,
  getStorageQuotaState,
} from '../../utils/blobUpload';

export function AdminStorageUsageCard({ compact = false }: { compact?: boolean }) {
  const [usage, setUsage] = useState<BlobUsageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [failedCount, setFailedCount] = useState(() => getSessionFailedUploadCount());

  useEffect(() => {
    return subscribeSessionFailedUploads(setFailedCount);
  }, []);

  const loadUsage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchBlobStorageUsage();
      setUsage(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch storage usage.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsage();
  }, [loadUsage]);

  const quota = usage?.configured
    ? getStorageQuotaState(usage.totalBytes, usage.limits.storageBytes)
    : null;

  const folderEntries = usage?.folders
    ? Object.entries(usage.folders).sort((a, b) => b[1].bytes - a[1].bytes)
    : [];

  return (
    <div className="bg-[#FCF9F2] border border-[#C6A15B]/60 p-5 rounded-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <HardDrive className="w-5 h-5 text-[#641E32] shrink-0" />
          <div>
            <h3 className="font-serif-display text-sm sm:text-base font-semibold text-[#3D1425]">
              Vercel Blob Image Storage
            </h3>
            <p className="text-[11px] text-[#5A4A42]">
              Public Blob store usage · Vercel Hobby allowances
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadUsage()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#7B1E13]/30 text-[#3D1425] hover:bg-[#F3EAD7] disabled:opacity-50 rounded-md cursor-pointer"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          Refresh
        </button>
      </div>

      {error ? (
        <div className="px-3 py-2 text-xs bg-[#7B1E13]/10 border border-[#7B1E13]/35 text-[#7B1E13] rounded-md flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : loading && !usage ? (
        <p className="text-xs text-[#5A4A42]">Checking live Vercel Blob storage...</p>
      ) : usage && !usage.configured ? (
        <div className="bg-[#F8F3E9] border border-[#9A3412]/35 p-4 rounded-md space-y-2 text-xs text-[#4A3B35]">
          <p className="font-semibold text-[#9A3412] flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Vercel Blob Store Not Connected Yet
          </p>
          <p className="leading-relaxed">
            {usage.message ||
              'Connect a PUBLIC Vercel Blob store in your Vercel dashboard so BLOB_READ_WRITE_TOKEN is injected automatically on the server.'}
          </p>
          {!compact ? (
            <ol className="list-decimal list-inside space-y-1 text-[11px] pt-1 text-[#3D1425]">
              <li>In Vercel Dashboard, open your project → <strong>Storage</strong> → <strong>Create Database / Store</strong> → <strong>Blob</strong>.</li>
              <li>Select <strong>Public</strong> access and connect it to this AVILASH project (this adds <code className="font-mono">BLOB_READ_WRITE_TOKEN</code> automatically).</li>
              <li>Push these changes to GitHub and trigger a new Vercel production deployment.</li>
            </ol>
          ) : null}
          {failedCount > 0 ? (
            <p className="text-[11px] font-medium text-[#7B1E13] pt-1">
              Failed uploads this session: {failedCount}
            </p>
          ) : null}
        </div>
      ) : usage && quota ? (
        <>
          {/* Quota Alert */}
          {quota.message ? (
            <div
              className={`px-3.5 py-2.5 text-xs rounded-md border flex items-start gap-2 ${
                quota.severity === 'exceeded' || quota.severity === 'critical'
                  ? 'bg-[#7B1E13]/10 border-[#7B1E13]/40 text-[#7B1E13]'
                  : 'bg-[#C6A15B]/15 border-[#C6A15B]/60 text-[#641E32]'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{quota.message}</span>
            </div>
          ) : (
            <p className="text-xs text-[#1F5C3A] flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Vercel Blob store connected and healthy ({formatBytes(quota.remainingBytes)} remaining).
            </p>
          )}

          {/* Storage Bar */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#3D1425]">
                Blob Storage Used: <span className="tabular-nums">{formatBytes(usage.totalBytes)}</span> of{' '}
                <span className="tabular-nums">{formatBytes(usage.limits.storageBytes)}</span>
                {usage.truncated ? ' (partial scan)' : ''}
              </span>
              <span className="font-semibold tabular-nums text-[#641E32]">
                {quota.percentUsed.toFixed(1)}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#E7D8BA] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  quota.severity === 'exceeded' || quota.severity === 'critical'
                    ? 'bg-[#7B1E13]'
                    : quota.severity === 'warning'
                    ? 'bg-[#B45309]'
                    : 'bg-[#1F5C3A]'
                }`}
                style={{ width: `${Math.max(1, quota.percentUsed)}%` }}
              />
            </div>
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white border border-[#7B1E13]/15 p-3 rounded-sm">
              <p className="text-[#5A4A42]">Uploaded Images</p>
              <p className="text-lg font-serif-display font-bold text-[#3D1425] tabular-nums mt-0.5">
                {usage.blobCount}
              </p>
            </div>
            <div className="bg-white border border-[#7B1E13]/15 p-3 rounded-sm">
              <p className="text-[#5A4A42]">Remaining Storage</p>
              <p className="text-lg font-serif-display font-bold text-[#1F5C3A] tabular-nums mt-0.5">
                {formatBytes(quota.remainingBytes)}
              </p>
            </div>
            <div className="bg-white border border-[#7B1E13]/15 p-3 rounded-sm">
              <p className="text-[#5A4A42]">Failed (Session)</p>
              <p
                className={`text-lg font-serif-display font-bold tabular-nums mt-0.5 ${
                  failedCount > 0 ? 'text-[#7B1E13]' : 'text-[#3D1425]'
                }`}
              >
                {failedCount}
              </p>
            </div>
            <div className="bg-white border border-[#7B1E13]/15 p-3 rounded-sm">
              <p className="text-[#5A4A42]">Folders Used</p>
              <p className="text-lg font-serif-display font-bold text-[#3D1425] tabular-nums mt-0.5">
                {folderEntries.length}
              </p>
            </div>
          </div>

          {/* Folder Breakdown */}
          {!compact && folderEntries.length > 0 ? (
            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-semibold text-[#3D1425]">Storage by Section</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {folderEntries.map(([folderName, stats]) => (
                  <div
                    key={folderName}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] bg-white border border-[#7B1E13]/15 rounded"
                  >
                    <span className="font-mono text-[#3D1425] truncate">{folderName}</span>
                    <span className="text-[#5A4A42] shrink-0 tabular-nums">
                      {stats.count} · {formatBytes(stats.bytes)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Honest Hobby Plan Allowance Clarification */}
          <p className="text-[11px] text-[#5A4A42] leading-relaxed border-t border-[#7B1E13]/15 pt-2.5">
            <strong>Vercel Hobby Plan notes:</strong> Blob Storage allowance is{' '}
            <strong>{formatBytes(VERCEL_HOBBY_LIMITS.storageBytes)}</strong>.{' '}
            Fast Origin Transfer (<strong>{formatBytes(VERCEL_HOBBY_LIMITS.fastOriginTransferBytes)}</strong>/mo)
            and Fast Data Transfer (<strong>{formatBytes(VERCEL_HOBBY_LIMITS.fastDataTransferBytes)}</strong>/mo)
            are tracked separately in your Vercel Dashboard → Usage.
          </p>
        </>
      ) : null}
    </div>
  );
}
