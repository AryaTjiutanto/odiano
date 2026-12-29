import { useAppSelector } from "../../hooks/useRedux";

type Props = {
    title: string,
    description?: string,
    withTitleSuffix?: boolean,

    ogImage?: string | null,
    ogDescription?: string,
    ogtitle?: string,
    url?: string
}

const DEFAULT_DESCRIPTION = "Odiano - Connect, share, and discover moments with your community.";

const SEO = ({
    title,
    description,
    withTitleSuffix = true,
    ogImage = `${window.location.origin}/img/preview.webp`,
    ogDescription,
    url = window.location.origin,

}: Props) => {
    const ogImageUrl = ogImage ?? `${window.location.origin}/img/preview.webp`
    const unreadNotificationCount = useAppSelector(state => state.notification.unreadCount);

    const titleWithUnreadNotificationCount = unreadNotificationCount > 0 ? `(${unreadNotificationCount}) ${title}` : title;
    const pageTitle = titleWithUnreadNotificationCount + (withTitleSuffix ? " · odiano" : "")

    return (
        <>
            <title>{pageTitle}</title>
            <meta name="description" content={description || DEFAULT_DESCRIPTION} />
            <meta
                name="keywords"
                content="social media, odiano, community, posts, friends"
            />
            <meta
                name="viewport"
                content="width=device-width, initial-scale=1.0"
            />

            {/* social */}
            <meta property="og:type" content="website" />
            <meta property="og:url" content={url} />
            <meta property="og:title" content={pageTitle} />
            <meta property="og:description" content={ogDescription ?? description} />
            <meta property="og:image" content={ogImageUrl} />

            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:url" content={url} />
            <meta name="twitter:title" content={pageTitle} />
            <meta name="twitter:description" content={ogDescription ?? description} />
            <meta name="twitter:image" content={ogImageUrl} />
        </>
    )
}

export default SEO;