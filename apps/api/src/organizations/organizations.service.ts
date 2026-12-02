import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '@repo/db';
import type {
  OrganizationListRequest,
  OrganizationListResponse,
  OrganizationDetailResponse,
} from '@repo/contracts';

const userSummarySelect = {
  id: true,
  email: true,
  name: true,
} satisfies Prisma.UserSelect;

const organizationListSelect = {
  id: true,
  name: true,
  status: true,
  website: true,
  createdAt: true,
  createdBy: { select: userSummarySelect },
  _count: { select: { users: true } },
} satisfies Prisma.OrganizationSelect;

const organizationDetailSelect = {
  ...organizationListSelect,
  description: true,
  updatedAt: true,
  approvedAt: true,
  approvedBy: { select: userSummarySelect },
} satisfies Prisma.OrganizationSelect;

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get all organizations with optional status filter
   */
  async findAll(
    options: OrganizationListRequest,
  ): Promise<OrganizationListResponse> {
    const { status, page, limit } = options;
    const where = status ? { status } : {};

    const [organizations, total] = await Promise.all([
      this.prisma.organization.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: organizationListSelect,
      }),
      this.prisma.organization.count({ where }),
    ]);

    return { organizations, total };
  }

  /**
   * Get a single organization by ID with full details
   */
  async findOne(id: string): Promise<OrganizationDetailResponse> {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
      select: organizationDetailSelect,
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID ${id} not found`);
    }

    return organization;
  }

  /**
   * Approve a pending organization (set status to ACTIVE)
   */
  async approve(
    id: string,
    approvedById: string,
  ): Promise<OrganizationDetailResponse> {
    return this.resolvePending(id, {
      status: 'ACTIVE',
      approvedById,
      approvedAt: new Date(),
    });
  }

  /**
   * Reject a pending organization (set status to REJECTED)
   */
  async reject(id: string): Promise<OrganizationDetailResponse> {
    return this.resolvePending(id, { status: 'REJECTED' });
  }

  /**
   * Only PENDING organizations can be approved or rejected. Filtering on status
   * in the update itself keeps two admins from acting on the same one.
   */
  private async resolvePending(
    id: string,
    data: Prisma.OrganizationUncheckedUpdateManyInput,
  ): Promise<OrganizationDetailResponse> {
    const { count } = await this.prisma.organization.updateMany({
      where: { id, status: 'PENDING' },
      data,
    });

    // Throws NotFoundException if the organization doesn't exist
    const organization = await this.findOne(id);

    if (count === 0) {
      throw new ConflictException(
        `Organization is ${organization.status}, only PENDING organizations can be approved or rejected`,
      );
    }

    return organization;
  }
}
