import { Controller, Get, Query } from '@nestjs/common';
import { API_ROUTES } from '../../../common/constants';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Role } from '../../users/enums/users-type.enum';
import { AuditService } from '../services/audit.service';

@Controller(API_ROUTES.AUDIT_LOGS)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Roles(Role.SuperAdmin, Role.Admin)
  @Get()
  findAll(
    @Query('pageNumber') pageNumber: number = 0,
    @Query('size') size: number = 20,
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
    @Query('action') action?: string,
  ) {
    return this.auditService.findAll(pageNumber, size, { entityType, entityId, action });
  }
}
