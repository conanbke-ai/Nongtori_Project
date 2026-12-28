import { listAccessibleFarmsForIdentity } from '@/app/features/farms/application/farm-access-service';
import { farmAccessRepository } from '@/app/features/farms/infrastructure/farm-access-repository';
import { requestIdentity } from '@/app/lib/farm-auth';

export async function listAccessibleFarms(request: Request) {
  return listAccessibleFarmsForIdentity(farmAccessRepository, requestIdentity(request));
}
