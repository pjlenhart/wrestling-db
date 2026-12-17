/** Small pieces the Insights panels share. */
import React from 'react';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { pct, rec } from '../format';

/** A titled card. */
export const Card = ({ title, subtitle, children, className = '' }) => (
    <section className={`ins-card ${className}`}>
        {(title || subtitle) && (
            <header className="ins-card-head">
                {title && <h2 className="ins-card-title">{title}</h2>}
                {subtitle && <p className="ins-card-sub">{subtitle}</p>}
            </header>
        )}
        {children}
    </section>
);

/** A headline number. */
export const Tile = ({ label, value, detail }) => (
    <div className="ins-tile">
        <div className="ins-tile-label">{label}</div>
        <div className="ins-tile-value">{value}</div>
        {detail && <div className="ins-tile-detail">{detail}</div>}
    </div>
);

export const Tiles = ({ children }) => <div className="ins-tiles">{children}</div>;

/** One finding: a bold lead-in and the numbers behind it. */
export const Point = ({ lead, children }) => (
    <li className="ins-point">
        <strong>{lead}.</strong> {children}
    </li>
);

export const Points = ({ children }) => <ul className="ins-points">{children}</ul>;

/** A caveat, set apart from the findings. */
export const Note = ({ children }) => (
    <p className="ins-note">
        <InfoOutlinedIcon className="ins-note-icon" />
        <span>{children}</span>
    </p>
);

/**
 * A plain table. `columns` are { key, label, align, render }; `rows` are
 * objects. The first column stays put while the rest scroll on a phone.
 */
export const Table = ({ columns, rows, rowKey = (r, i) => i, empty = 'Nothing yet.', caption }) => (
    <div className="ins-table-wrap">
        <table className="ins-table">
            {caption && <caption className="ins-sr">{caption}</caption>}
            <thead>
                <tr>
                    {columns.map((c) => (
                        <th key={c.key} className={c.align === 'left' ? 'is-left' : ''} scope="col">
                            {c.label}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.length === 0 && (
                    <tr>
                        <td colSpan={columns.length} className="ins-table-empty">
                            {empty}
                        </td>
                    </tr>
                )}
                {rows.map((row, i) => (
                    <tr key={rowKey(row, i)}>
                        {columns.map((c) => (
                            <td key={c.key} className={c.align === 'left' ? 'is-left' : ''}>
                                {c.render ? c.render(row) : row[c.key]}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

/**
 * Win rate when we scored first against when the opponent did, one pair of
 * bars per team. Maroon is us, gray the opponent; every bar carries its
 * number, and the record is in the tooltip and the label.
 */
export const FirstScoreChart = ({ rows }) => (
    <figure className="ins-fs">
        <div className="ins-legend" aria-hidden="true">
            <span className="ins-legend-item">
                <span className="ins-swatch is-us" /> We scored first
            </span>
            <span className="ins-legend-item">
                <span className="ins-swatch is-them-soft" /> They scored first
            </span>
        </div>
        <div className="ins-fs-plot">
            <div className="ins-fs-mid" aria-hidden="true">
                <span>50%</span>
            </div>
            {rows.map(({ label, us, them }) => (
                <div className="ins-fs-row" key={label}>
                    <div className="ins-fs-team">{label}</div>
                    <div className="ins-fs-bars">
                        {[
                            ['is-us', 'scored first', us],
                            ['is-them', 'the opponent scored first', them],
                        ].map(([cls, words, r]) => {
                            const n = r.w + r.l;
                            const p = n ? r.w / n : 0;
                            const tip = `${label}, ${words}: won ${r.w}, lost ${r.l} (${pct(n ? p : null)})`;
                            return (
                                <div className="ins-fs-bar-row" key={cls} title={tip}>
                                    <div className={`ins-fs-bar ${cls}`} style={{ width: `${Math.max(p * 100, 0.6)}%` }} />
                                    <span className="ins-fs-value">
                                        {pct(n ? p : null)} <span className="ins-fs-rec">({rec(r)})</span>
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
        <figcaption className="ins-sr">
            {rows
                .map(({ label, us, them }) => `${label}: ${rec(us)} when we scored first, ${rec(them)} when they did.`)
                .join(' ')}
        </figcaption>
    </figure>
);

/**
 * A row of shares that add up to the whole: what came next after a
 * takedown. `parts` are { label, n, tone }; tone 'us' or 'them' colors
 * the parts that matter, the rest stay gray.
 */
export const ShareBar = ({ parts, total }) => (
    <div className="ins-share" role="img" aria-label={parts.map((p) => `${p.label} ${p.n} of ${total}`).join(', ')}>
        {parts
            .filter((p) => p.n > 0)
            .map((p) => (
                <span
                    key={p.label}
                    className={`ins-share-part is-${p.tone || 'neutral'}`}
                    style={{ flexGrow: p.n }}
                    title={`${p.label}: ${p.n} of ${total} (${pct(p.n / total)})`}
                />
            ))}
    </div>
);

