
import type { RequestHandler } from 'express';

import * as ContributionService from './capital-contribution.service.js';

/**
 * Safely extract a route parameter.
 */
const getRouteParam = (
  value: string | string[] | undefined,
  paramName: string
): string => {
  if (typeof value !== 'string' || !value.trim()) {
    throw Object.assign(
      new Error(`Invalid or missing route parameter: ${paramName}`),
      { statusCode: 400 }
    );
  }

  return value.trim();
};

/**
 * Get authenticated user ID.
 */
const getUserId = (userId: string | undefined): string => {
  if (!userId) {
    throw Object.assign(
      new Error('Authentication required'),
      { statusCode: 401 }
    );
  }

  return userId;
};

/**
 * Create a new capital contribution.
 * All active farm members can create their own contributions.
 */
export const createContribution: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const userId = getUserId(req.userId);

    const contribution =
      await ContributionService.createContribution(
        userId,
        req.body
      );

    res.status(201).json({
      success: true,
      message: 'Contribution recorded successfully',
      data: contribution
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all contributions from active farm members.
 */
export const getAllContributions: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const userId = getUserId(req.userId);
    console.log("USERRIDDD",userId)

    const contributions =
      await ContributionService.getAllContributions(userId);

    res.status(200).json({
      success: true,
      count: contributions.length,
      data: contributions
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all active members with their contribution summaries.
 */
export const getMemberContributionSummary: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const userId = getUserId(req.userId);

    const members =
      await ContributionService.getMemberContributionSummary(userId);

    res.status(200).json({
      success: true,
      count: members.length,
      data: members
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get an individual member's contribution history.
 */
export const getMemberContributions: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const userId = getUserId(req.userId);

    const partnerId = getRouteParam(
      req.params.partnerId,
      'partnerId'
    );

    const result =
      await ContributionService.getMemberContributions(
        userId,
        partnerId
      );

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get individual contribution details.
 */
export const getContributionById: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const userId = getUserId(req.userId);

    const contributionId = getRouteParam(
      req.params.id,
      'id'
    );

    const contribution =
      await ContributionService.getContributionById(
        userId,
        contributionId
      );

    res.status(200).json({
      success: true,
      data: contribution
    });
  } catch (error) {
    next(error);
  }
};
