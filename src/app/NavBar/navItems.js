// The site's pages as the navbar shows them. The first group's pages sit in
// the bar itself; the others open from a dropdown on wide screens. The phone
// drawer lists every group with its heading.
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import SportsKabaddiIcon from '@mui/icons-material/SportsKabaddi';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import GroupsIcon from '@mui/icons-material/Groups';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import InsightsIcon from '@mui/icons-material/Insights';
import PlaylistPlayIcon from '@mui/icons-material/PlaylistPlay';
import SearchIcon from '@mui/icons-material/Search';
import AssignmentIcon from '@mui/icons-material/Assignment';
import SchoolIcon from '@mui/icons-material/School';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

export const HOME = { link: '/home', display: 'Home', Icon: HomeRoundedIcon, match: ['/', '/home'] };

export const NAV_GROUPS = [
    {
        id: 'main',
        heading: 'Results',
        items: [
            { link: '/matches', display: 'Dual Meets', Icon: SportsKabaddiIcon },
            { link: '/seasons', display: 'Seasons', Icon: CalendarMonthIcon },
            { link: '/wrestlers', display: 'Wrestlers', Icon: GroupsIcon },
            { link: '/records', display: 'Records', Icon: EmojiEventsIcon },
            { link: '/insights', display: 'Insights', Icon: InsightsIcon },
        ],
    },
    {
        id: 'film',
        heading: 'Film',
        items: [
            {
                link: '/matchPlaylists',
                display: 'Match Playlists',
                description: 'Match film by event',
                Icon: PlaylistPlayIcon,
            },
            {
                link: '/moveSearch',
                display: 'Move Search',
                description: 'Techniques and tutorials',
                Icon: SearchIcon,
            },
        ],
    },
    {
        id: 'more',
        heading: 'More',
        items: [
            {
                link: '/scoresheet',
                display: 'Scoresheets',
                description: 'Every scored dual and tournament bout',
                Icon: AssignmentIcon,
            },
            {
                link: '/schools',
                display: 'School Directory',
                description: 'MPSSAA regions and divisions',
                Icon: SchoolIcon,
            },
            {
                link: '/about',
                display: 'About',
                description: 'How the site works, FAQ',
                Icon: InfoOutlinedIcon,
            },
        ],
    },
];

/** Whether the page at `pathname` belongs to this nav item. */
export const isActive = (item, pathname = '') => {
    const path = pathname.replace(/\/+$/, '') || '/';
    if (item.match) return item.match.includes(path);
    return path === item.link || path.startsWith(`${item.link}/`);
};
