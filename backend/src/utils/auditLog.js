const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const auditLog = async ({ actorId, actorRole, action, resourceType, resourceId, ipAddress, metadata }) => {
  try {
    await prisma.auditLog.create({
      data: { actorId, actorRole, action, resourceType, resourceId: resourceId || null, ipAddress: ipAddress || null, metadata: metadata || {} },
    });
  } catch (_) { /* never block main flow */ }
};

module.exports = { auditLog };
