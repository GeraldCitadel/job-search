import bcrypt from 'bcryptjs'
import { prisma } from '~/lib/db.server'

export async function verifyLogin(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  })

  if (!user || !user.passwordHash) {
    return null
  }

  const isValid = await bcrypt.compare(password, user.passwordHash)
  if (!isValid) return null

  return user
}

export async function registerUser(email: string, password: string, name: string) {
  const passwordHash = await bcrypt.hash(password, 10)

  return prisma.user.create({
    data: {
      email: email.toLowerCase().trim(),
      name,
      passwordHash,
      profile: {
        create: {
          fullName: name,
          rawCvText: '',
          skills: [],
          targetRoles: ['Frontend Developer', 'Fullstack Developer'],
          targetCities: ['Port Harcourt', 'Abuja', 'Lagos', 'Owerri'],
          targetCountries: ['Nigeria', 'Canada', 'United Kingdom', 'United States'],
        },
      },
    },
  })
}

export async function findOrCreateGoogleUser(googleProfile: {
  email: string
  name: string
  avatarUrl?: string
  googleId: string
}) {
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { googleId: googleProfile.googleId },
        { email: googleProfile.email.toLowerCase().trim() },
      ],
    },
  })

  if (existingUser) {
    if (!existingUser.googleId) {
      return prisma.user.update({
        where: { id: existingUser.id },
        data: {
          googleId: googleProfile.googleId,
          avatarUrl: existingUser.avatarUrl || googleProfile.avatarUrl,
        },
      })
    }
    return existingUser
  }

  return prisma.user.create({
    data: {
      email: googleProfile.email.toLowerCase().trim(),
      name: googleProfile.name,
      avatarUrl: googleProfile.avatarUrl,
      googleId: googleProfile.googleId,
      profile: {
        create: {
          fullName: googleProfile.name,
          rawCvText: '',
          skills: [],
          targetRoles: ['Frontend Developer', 'Fullstack Developer'],
          targetCities: ['Port Harcourt', 'Abuja', 'Lagos', 'Owerri'],
          targetCountries: ['Nigeria', 'Canada', 'United Kingdom', 'United States'],
        },
      },
    },
  })
}