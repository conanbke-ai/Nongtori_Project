import { NextResponse } from 'next/server';
import { listAccessibleFarms } from '@/app/api/_lib/farm-access';
import { loadFarmStructure } from '@/app/features/farms/application/farm-structure-service';
import { farmStructureRepository } from '@/app/features/farms/infrastructure/farm-structure-repository';

export const runtime = 'edge';

export async function GET(request: Request) {
  const farms = await loadFarmStructure(farmStructureRepository, () => listAccessibleFarms(request));
  if (farms === null) return NextResponse.json({ farms: [], setupRequired: true });

  return NextResponse.json({
    farms,
    setupRequired: farms.length === 0,
    inputPolicy: 'VENDOR_CONFIGURES_STRUCTURE_USERS_NEVER_TYPE_INTERNAL_IDS',
  });
}
