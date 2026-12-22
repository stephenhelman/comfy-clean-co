import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { logActivity, ACTIVITY_EVENTS } from '@/lib/activityLog'
import { sendSms } from '@/lib/communications/sendSms'
import { COMM_EVENT_TYPES, SMS_TEMPLATES } from '@/lib/communications/templates'
import { isAutomationEnabled } from '@/lib/automations/checkAutomation'
import { fetchPlaceData } from '@/lib/googlePlaces'

// GET /api/cron/poll-google-reviews — triggered weekly (Mondays 8 AM) by Vercel Cron.
// This is the ONLY caller of the Places Atmosphere SKU. Public pages read the DB.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const settings = await db.businessSettings.findFirst({
    select: {
      googlePlaceId: true,
      adminNotificationPhone: true,
    },
  })

  if (!settings?.googlePlaceId) {
    return NextResponse.json({ skipped: 'no_place_id' })
  }

  if (!process.env.GOOGLE_PLACES_API_KEY) {
    return NextResponse.json({ skipped: 'no_api_key' })
  }

  const placeData = await fetchPlaceData(settings.googlePlaceId)
  if (!placeData) return NextResponse.json({ error: 'places_fetch_failed' }, { status: 502 })

  // Update aggregate rating on BusinessSettings
  if (placeData.rating !== null || placeData.count !== null) {
    await db.businessSettings.updateMany({
      data: {
        googleOverallRating: placeData.rating,
        googleTotalRatings: placeData.count,
      },
    })
  }

  let newCount = 0
  let negativeAlertSent = false

  for (const review of placeData.reviews) {
    // Stable resource name from Places (New): places/{id}/reviews/{id}
    const googleReviewId = review.id

    const existing = await db.googleReview.findUnique({ where: { googleReviewId } })
    if (existing) continue

    const publishedAt = review.publishedAt
    const isNegative = review.rating <= 3

    await db.googleReview.create({
      data: {
        googleReviewId,
        authorName: review.authorName,
        rating: review.rating,
        text: review.text,
        publishedAt,
        pulledAt: new Date(),
        flagged: isNegative,
        source: 'poll',
      },
    })

    await logActivity({
      eventType: isNegative ? ACTIVITY_EVENTS.NEGATIVE_REVIEW_RECEIVED : ACTIVITY_EVENTS.REVIEW_RECEIVED,
      description: `${review.rating}-star Google review from ${review.authorName}`,
      linkPath: `/reviews`,
    })

    // Alert admin for new negative reviews
    if (isNegative && !negativeAlertSent && settings.adminNotificationPhone) {
      const alertEnabled = await isAutomationEnabled('adminAlerts', 'negativeReview')
      if (alertEnabled) {
        void sendSms({
          to: settings.adminNotificationPhone,
          body: SMS_TEMPLATES.ADMIN_NEGATIVE_REVIEW({
            rating: review.rating,
            author: review.authorName,
          }),
          eventType: COMM_EVENT_TYPES.ADMIN_NEGATIVE_REVIEW,
          recipientName: 'Admin',
          skipOptInCheck: true,
        }).catch((err: unknown) => console.error('Negative review alert SMS failed:', err))
        negativeAlertSent = true
      }
    }

    newCount++
  }

  return NextResponse.json({ newReviews: newCount })
}
