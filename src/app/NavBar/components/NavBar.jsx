import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { HOME, NAV_GROUPS, isActive } from '../navItems';
import '../styles/NavBarStyles.css';

const [MAIN, ...MENUS] = NAV_GROUPS;

const Brand = () => (
    <a href={HOME.link} className="navbar-brand" aria-label="Towson Wrestling DB, home">
        <img src="/stars-maroon.png" alt="" className="navbar-brand-mark" />
        <span className="navbar-brand-name">Towson Wrestling</span>
    </a>
);

/**
 * One of the bar's dropdowns (Film, More). Opens on hover for a mouse and on
 * click or Enter for touch and keyboard; Escape or a click outside closes it.
 */
const NavMenu = ({ group, pathname, open, onOpen, onClose }) => {
    const ref = useRef(null);
    const closeTimer = useRef(null);
    const active = group.items.some((item) => isActive(item, pathname));

    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e) => {
            if (ref.current && !ref.current.contains(e.target)) onClose();
        };
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('touchstart', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('touchstart', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [open, onClose]);

    useEffect(() => () => clearTimeout(closeTimer.current), []);

    const hoverOpen = (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(closeTimer.current);
        onOpen();
    };
    const hoverClose = (e) => {
        if (e.pointerType !== 'mouse') return;
        closeTimer.current = setTimeout(onClose, 150);
    };

    return (
        <div
            className="navbar-menu"
            ref={ref}
            onPointerEnter={hoverOpen}
            onPointerLeave={hoverClose}
        >
            <button
                type="button"
                className={`navbar-link navbar-menu-trigger${active ? ' is-active' : ''}${open ? ' is-open' : ''}`}
                aria-haspopup="true"
                aria-expanded={open}
                onClick={() => (open ? onClose() : onOpen())}
            >
                {group.heading}
                <ExpandMoreIcon className="navbar-menu-caret" />
            </button>
            <div className={`navbar-menu-panel${open ? ' is-open' : ''}`} role="menu">
                {group.items.map(({ link, display, description, Icon }) => (
                    <a
                        key={link}
                        href={link}
                        role="menuitem"
                        tabIndex={open ? 0 : -1}
                        className={`navbar-menu-item${isActive({ link }, pathname) ? ' is-active' : ''}`}
                    >
                        <span className="navbar-menu-icon">
                            <Icon fontSize="small" />
                        </span>
                        <span className="navbar-menu-text">
                            <span className="navbar-menu-title">{display}</span>
                            {description && (
                                <span className="navbar-menu-desc">{description}</span>
                            )}
                        </span>
                    </a>
                ))}
            </div>
        </div>
    );
};

const NavBar = () => {
    const { pathname } = useLocation();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [openMenu, setOpenMenu] = useState(null);
    const [collapsed, setCollapsed] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const barRef = useRef(null);
    const brandRef = useRef(null);
    const measureRef = useRef(null);
    const appBarRef = useRef(null);

    // Collapse to the hamburger whenever the brand and the links can't all
    // fit on one line. A hidden copy of the link row reports the width the
    // links need, so this keeps working as links are added or fonts load.
    useLayoutEffect(() => {
        const bar = barRef.current;
        const brand = brandRef.current;
        const measure = measureRef.current;
        if (!bar || !brand || !measure) return undefined;

        const check = () => {
            const style = window.getComputedStyle(bar);
            const available =
                bar.clientWidth -
                parseFloat(style.paddingLeft) -
                parseFloat(style.paddingRight) -
                brand.offsetWidth -
                24;
            const needsCollapse = measure.scrollWidth > available;
            setCollapsed(needsCollapse);
            if (!needsCollapse) setDrawerOpen(false);
            if (needsCollapse) setOpenMenu(null);
        };

        check();
        // Measured on the next frame: changing the layout inside the
        // observer's own callback trips "ResizeObserver loop" errors.
        let frame = null;
        const observer = new ResizeObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(check);
        });
        observer.observe(bar);
        observer.observe(brand);
        observer.observe(measure);
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, []);

    // The bar floats over the page, so anything that sticks to the top of the
    // window (table headers) has to stop at its bottom edge instead. Publish
    // that edge as --navbar-bottom, kept current as the bar changes height.
    useLayoutEffect(() => {
        const bar = appBarRef.current;
        if (!bar) return undefined;
        const publish = () =>
            document.documentElement.style.setProperty(
                '--navbar-bottom',
                `${Math.ceil(bar.getBoundingClientRect().bottom)}px`,
            );
        publish();
        let frame = null;
        const observer = new ResizeObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(publish);
        });
        observer.observe(bar);
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, []);

    // Once the page moves, the band around the pill turns solid so nothing
    // scrolling underneath shows through above a stuck table header.
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 0);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const renderLinks = (measuring = false) => (
        <>
            {MAIN.items.map((item) => {
                const active = !measuring && isActive(item, pathname);
                return (
                    <a
                        key={item.link}
                        href={item.link}
                        tabIndex={measuring ? -1 : undefined}
                        className={`navbar-link${active ? ' is-active' : ''}`}
                        aria-current={active ? 'page' : undefined}
                    >
                        {item.display}
                    </a>
                );
            })}
            {MENUS.map((group) =>
                measuring ? (
                    <span key={group.id} className="navbar-link navbar-menu-trigger">
                        {group.heading}
                        <ExpandMoreIcon className="navbar-menu-caret" />
                    </span>
                ) : (
                    <NavMenu
                        key={group.id}
                        group={group}
                        pathname={pathname}
                        open={openMenu === group.id}
                        onOpen={() => setOpenMenu(group.id)}
                        onClose={() => setOpenMenu((cur) => (cur === group.id ? null : cur))}
                    />
                ),
            )}
        </>
    );

    const drawerItem = (item) => {
        const { link, display, Icon } = item;
        const active = isActive(item, pathname);
        return (
            <a
                key={link}
                href={link}
                className={`navbar-drawer-item${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
            >
                <Icon className="navbar-drawer-icon" />
                <span>{display}</span>
            </a>
        );
    };

    return (
        <AppBar
            position="fixed"
            className={`navbar-appbar${scrolled ? ' is-scrolled' : ''}`}
            ref={appBarRef}
            elevation={0}
        >
            <nav className="navbar-bar" ref={barRef} aria-label="Main">
                <div ref={brandRef} className="navbar-brand-wrap">
                    <Brand />
                </div>

                <div className="navbar-links navbar-measure" ref={measureRef} aria-hidden="true">
                    {renderLinks(true)}
                </div>

                {!collapsed && <div className="navbar-links">{renderLinks()}</div>}

                {collapsed && (
                    <IconButton
                        className="navbar-menu-button"
                        aria-label="Open menu"
                        onClick={() => setDrawerOpen(true)}
                    >
                        <MenuIcon />
                    </IconButton>
                )}
            </nav>

            <Drawer
                anchor="right"
                open={collapsed && drawerOpen}
                onClose={() => setDrawerOpen(false)}
                PaperProps={{ className: 'navbar-drawer' }}
            >
                <div className="navbar-drawer-head">
                    <Brand />
                    <IconButton
                        className="navbar-menu-button"
                        aria-label="Close menu"
                        onClick={() => setDrawerOpen(false)}
                    >
                        <CloseIcon />
                    </IconButton>
                </div>
                <div className="navbar-drawer-body">
                    {drawerItem(HOME)}
                    {NAV_GROUPS.map((group) => (
                        <section key={group.id} className="navbar-drawer-group">
                            <div className="navbar-drawer-heading">{group.heading}</div>
                            {group.items.map(drawerItem)}
                        </section>
                    ))}
                </div>
            </Drawer>
        </AppBar>
    );
};

export default NavBar;
