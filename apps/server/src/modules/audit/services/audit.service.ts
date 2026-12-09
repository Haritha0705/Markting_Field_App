import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';
import { User } from '../../users/entities/user.entity';
import { PageResponseDto } from '../../../common/dto/page-response';

export interface AuditEntry {
  action: string;
  entityType: string;
  entityId?: string | null;
  actorId?: string | null;
  details?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
  ) {}

  /** Records an action. Never throws: a failed audit write must not undo the action. */
  async log(entry: AuditEntry): Promise<void> {
    try {
      await this.auditRepo.save(
        this.auditRepo.create({
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId ?? null,
          actor: entry.actorId ? ({ id: entry.actorId } as User) : null,
          details: entry.details ?? null,
        }),
      );
    } catch (err) {
      this.logger.error(`Could not write audit log "${entry.action}"`, err as Error);
    }
  }

  async findAll(
    pageNumber: number,
    size: number,
    filter: { entityType?: string; entityId?: string; action?: string } = {},
  ): Promise<PageResponseDto<AuditLog>> {
    const where: FindOptionsWhere<AuditLog> = {};
    if (filter.entityType) where.entityType = filter.entityType;
    if (filter.entityId) where.entityId = filter.entityId;
    if (filter.action) where.action = filter.action;

    const take = Math.min(Math.max(Number(size) || 20, 1), 100);
    const page = Math.max(Number(pageNumber) || 0, 0);
    const [items, totalElements] = await this.auditRepo.findAndCount({
      where,
      relations: { actor: true },
      order: { createdAt: 'DESC' },
      skip: page * take,
      take,
    });
    return new PageResponseDto(items, page, take, totalElements, Math.ceil(totalElements / take));
  }
}
