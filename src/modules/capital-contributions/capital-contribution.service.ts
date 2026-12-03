
import { prisma } from '../../lib/prisma.js';

type ContributionType =
  | 'INITIAL_CAPITAL'
  | 'ADDITIONAL_CAPITAL';

type CreateContributionInput = {
  contributionType: ContributionType;
  amount: number;
  contributionDate?: string;
  description?: string;
  partnerId?: string;
};

const httpError = (statusCode: number, message: string) => {
  return Object.assign(new Error(message), { statusCode });
};

/**
 * Verify that the user has an approved account.
 * No farm membership is required.
 */
const getApprovedUser = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      isSuperAdmin: true,
      accountStatus: true
    }
  });

  if (!user || user.accountStatus !== 'APPROVED') {
    throw httpError(403, 'Your account is not approved');
  }

  return user;
};

/**
 * Verify that a contribution partner is an approved,
 * registered member and not the SuperAdmin account.
 */
const getApprovedPartner = async (partnerId: string) => {
  const partner = await prisma.user.findFirst({
    where: {
      id: partnerId,
      accountStatus: 'APPROVED',
      isSuperAdmin: false
    },
    select: {
      id: true,
      name: true,
      email: true
    }
  });

  if (!partner) {
    throw httpError(404, 'Approved member not found');
  }

  return partner;
};

/**
 * Create a contribution.
 *
 * Normal members can create contributions for themselves.
 * SuperAdmin can record contributions for approved members.
 */
export const createContribution = async (
  userId: string,
  data: CreateContributionInput
) => {
  const user = await getApprovedUser(userId);

  if (
    !['INITIAL_CAPITAL', 'ADDITIONAL_CAPITAL'].includes(
      data.contributionType
    )
  ) {
    throw httpError(400, 'Invalid contribution type');
  }

  if (
    typeof data.amount !== 'number' ||
    !Number.isFinite(data.amount) ||
    data.amount <= 0
  ) {
    throw httpError(
      400,
      'Contribution amount must be greater than zero'
    );
  }

  // Normal users can only record their own contributions.
  // SuperAdmin can select another approved member.
  const partnerId = user.isSuperAdmin
    ? data.partnerId || userId
    : userId;

  const partner = await getApprovedPartner(partnerId);

  const contributionDate = data.contributionDate
    ? new Date(data.contributionDate)
    : new Date();

  if (Number.isNaN(contributionDate.getTime())) {
    throw httpError(400, 'Invalid contribution date');
  }

  const description = data.description?.trim();

  return prisma.capitalContribution.create({
    data: {
      partnerId: partner.id,
      recordedById: userId,
      contributionType: data.contributionType,
      amount: data.amount,
      contributionDate,
      description: description || null,
      status: 'DRAFT'
    },
    include: {
      partner: {
        select: {
          id: true,
          name: true,
          email: true
        }
      },
      recordedBy: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });
};

/**
 * Get all contributions from approved registered members.
 */
export const getAllContributions = async (userId: string) => {
  await getApprovedUser(userId);

  return prisma.capitalContribution.findMany({
    where: {
      partner: {
        accountStatus: 'APPROVED',
        isSuperAdmin: false
      }
    },
    include: {
      partner: {
        select: {
          id: true,
          name: true,
          email: true
        }
      },
      recordedBy: {
        select: {
          id: true,
          name: true
        }
      }
    },
    orderBy: {
      contributionDate: 'desc'
    }
  });
};

/**
 * Get all approved registered members with contribution summaries.
 */
export const getMemberContributionSummary = async (
  userId: string
) => {
  await getApprovedUser(userId);

  const members = await prisma.user.findMany({
    where: {
      accountStatus: 'APPROVED',
      isSuperAdmin: false
    },
    select: {
      id: true,
      name: true,
      email: true,

      contributionsMade: {
        select: {
          id: true,
          amount: true,
          contributionType: true,
          status: true,
          contributionDate: true
        },
        orderBy: {
          contributionDate: 'desc'
        }
      }
    },
    orderBy: {
      name: 'asc'
    }
  });

  return members.map((member) => {
    const approved = member.contributionsMade.filter(
      (item) => item.status === 'APPROVED'
    );

    const pending = member.contributionsMade.filter(
      (item) => item.status === 'DRAFT'
    );

    const initialCapital = approved
      .filter(
        (item) => item.contributionType === 'INITIAL_CAPITAL'
      )
      .reduce((sum, item) => sum + Number(item.amount), 0);

    const additionalCapital = approved
      .filter(
        (item) => item.contributionType === 'ADDITIONAL_CAPITAL'
      )
      .reduce((sum, item) => sum + Number(item.amount), 0);

    const pendingAmount = pending.reduce(
      (sum, item) => sum + Number(item.amount),
      0
    );

    return {
      id: member.id,
      name: member.name,
      email: member.email,

      initialCapital,
      additionalCapital,
      totalApprovedContribution:
        initialCapital + additionalCapital,
      pendingAmount,

      totalContributions: member.contributionsMade.length,
      approvedContributions: approved.length,
      pendingContributions: pending.length
    };
  });
};

/**
 * Get an individual approved member's complete contribution history.
 */
export const getMemberContributions = async (
  userId: string,
  partnerId: string
) => {
  await getApprovedUser(userId);

  const partner = await getApprovedPartner(partnerId);

  const contributions = await prisma.capitalContribution.findMany({
    where: {
      partnerId
    },
    include: {
      recordedBy: {
        select: {
          id: true,
          name: true
        }
      }
    },
    orderBy: {
      contributionDate: 'desc'
    }
  });

  const approved = contributions.filter(
    (item) => item.status === 'APPROVED'
  );

  const initialCapital = approved
    .filter(
      (item) => item.contributionType === 'INITIAL_CAPITAL'
    )
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const additionalCapital = approved
    .filter(
      (item) => item.contributionType === 'ADDITIONAL_CAPITAL'
    )
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const pendingAmount = contributions
    .filter((item) => item.status === 'DRAFT')
    .reduce((sum, item) => sum + Number(item.amount), 0);

  return {
    member: partner,

    summary: {
      initialCapital,
      additionalCapital,
      totalApprovedContribution:
        initialCapital + additionalCapital,
      pendingAmount,
      totalRecords: contributions.length,
      approvedContributions: approved.length,
      pendingContributions: contributions.filter(
        (item) => item.status === 'DRAFT'
      ).length
    },

    contributions
  };
};

/**
 * Get one contribution by ID.
 */
export const getContributionById = async (
  userId: string,
  contributionId: string
) => {
  await getApprovedUser(userId);

  const contribution = await prisma.capitalContribution.findFirst({
    where: {
      id: contributionId,
      partner: {
        accountStatus: 'APPROVED',
        isSuperAdmin: false
      }
    },
    include: {
      partner: {
        select: {
          id: true,
          name: true,
          email: true
        }
      },
      recordedBy: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  if (!contribution) {
    throw httpError(404, 'Contribution not found');
  }

  return contribution;
};
