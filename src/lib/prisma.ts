import { PrismaClient } from '@prisma/client'

// Essa é uma variável global que armazenará a instância do PrismaClient.
// É um truque necessário para que o Next.js não crie múltiplas instâncias
// do cliente durante o desenvolvimento (Hot Reload).
const globalForPrisma = global as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['query'], // Opcional: Mostra as queries SQL no console
  })

// Em ambiente de desenvolvimento, a instância é salva no objeto global.
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma