import { NextResponse } from 'next/server';
import {
  getFarmMember,
  publicMemberAccountCode,
  publicMemberName,
  publicSnapshotName,
  requestIdentity,
} from '@/app/lib/farm-auth';
import { listAccessibleFarms } from '@/app/api/_lib/farm-access';
import { pestTargets, findPestTarget } from '@/app/features/pests/domain/catalog';
import { loadFarmerDashboard } from '@/app/features/farms/application/farmer-dashboard-service';
import {
  createDashboardPestRepository, farmerDashboardRepository,
} from '@/app/features/farms/infrastructure/farmer-dashboard-repository';
import type { FarmPermissions } from '@/app/lib/farm-permissions';

export const runtime = 'edge';

const noPermissions: FarmPermissions = {
  viewRevenue: false,
  manageMembers: false,
  manageFarm: false,
  uploadMedia: false,
  reviewAlerts: false,
  viewHistory: false,
};

export async function GET(request: Request) {
  const result = await loadFarmerDashboard({
    repository: farmerDashboardRepository,
    createPestRepository: createDashboardPestRepository,
    listAccessibleFarms: () => listAccessibleFarms(request),
    getFarmMember: farmId => getFarmMember(request, farmId),
    readQuery() {
      const url = new URL(request.url);
      const identity = requestIdentity(request);
      const requestedFarmId = url.searchParams.get('farmId')?.trim() ?? '';
      const localDate = url.searchParams.get('date')?.trim() ?? '';
      const alertStatus = url.searchParams.get('alertStatus') === 'DONE' ? 'DONE' : 'OPEN';
      const requestedAlertPage = Number(url.searchParams.get('alertPage') ?? '1');
      const alertPage = Number.isFinite(requestedAlertPage) ? Math.max(1, Math.floor(requestedAlertPage)) : 1;
      const alertLimit = 20;
      const pestCode = url.searchParams.get('pestCode')?.trim() ?? '';
      if (pestCode && !findPestTarget(pestCode)) return null;
      return { identity, requestedFarmId, localDate, pestCode, alertStatus, alertPage, alertLimit };
    },
  });

  if (result.kind === 'invalid-pest') return NextResponse.json({ error: '병해충 종류를 확인해 주세요.' }, { status: 422 });
  if (result.kind === 'forbidden') return NextResponse.json({ error: '이 농장의 사용 권한을 확인할 수 없습니다.' }, { status: 403 });

  const { farms, identity } = result;
  if (result.kind === 'setup') {
    const { guides, alertLimit } = result;
    return NextResponse.json({
      farms,
      account: {
        authenticated: Boolean(identity.userId || identity.email),
        memberId: null,
        loginId: null,
        email: identity.email || null,
        displayName: null,
        publicName: null,
        accountCode: null,
        phone: null,
        phoneVerified: false,
        notificationsEnabled: false,
        preferredLanguage: 'ko',
        role: null,
        roleLabel: null,
        permissions: noPermissions,
        loginManagedExternally: true,
      },
      selectedFarm: null,
      summary: {
        robotCount: 0,
        todayRecordedSessions: 0,
        alertCount: 0,
        pestBreakdown: pestTargets.map((target) => ({ code: target.code, label: target.labels.ko, openCount: 0, capability: target.capability })),
        harvestCandidates: 0,
        pendingSessions: 0,
      },
      alertPagination: { status: 'OPEN', page: 1, limit: alertLimit, total: 0, pageCount: 0, openCount: 0, doneCount: 0 },
      pendingSessionsByItem: [],
      cameras: [], alerts: [], recentSessions: [], items: [], guides,
      setupRequired: true,
      membershipRequired: Boolean(identity.userId || identity.email),
    });
  }

  const { member, selectedFarm, profile, pests, activity, revenue, summary } = result;
  const safeAlerts = pests.rows.map((alert) => {
    const { reviewer_member_id: reviewerMemberId, ...publicAlert } = alert;
    return {
      ...publicAlert,
      reviewer_name: alert.reviewed_at
        ? publicSnapshotName(alert.reviewer_name, {
          memberId: reviewerMemberId,
          farmId: selectedFarm.id,
          role: alert.reviewer_role,
        })
        : null,
    };
  });

  const response: Record<string, unknown> = {
    farms,
    account: {
      authenticated: true,
      memberId: member.id,
      loginId: member.loginId,
      email: member.email ?? (identity.email || null),
      displayName: member.displayName,
      publicName: publicMemberName(member),
      accountCode: publicMemberAccountCode(member),
      phone: member.phone,
      phoneVerified: Boolean(profile?.phone_verified_at),
      notificationsEnabled: Boolean(profile?.notifications_enabled),
      preferredLanguage: member.preferredLanguage,
      role: member.role,
      roleLabel: member.roleLabel,
      permissions: member.permissions,
      loginManagedExternally: true,
    },
    selectedFarm,
    summary,
    alertPagination: pests.pagination,
    cameras: activity.cameras,
    alerts: safeAlerts,
    recentSessions: activity.sessions,
    pendingSessionsByItem: activity.pendingByItem,
    items: activity.items,
    guides: activity.guides,
    setupRequired: false,
    membershipRequired: false,
  };
  if (revenue) {
    response.revenueForecasts = revenue.revenueForecasts;
    response.forecastJobs = revenue.forecastJobs;
  }
  return NextResponse.json(response);
}
