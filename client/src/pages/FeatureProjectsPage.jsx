import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useLocation, Navigate, Link } from 'react-router-dom';
import { Search, SlidersHorizontal, X, ArrowLeftRight } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { SeoHead } from '../components/SeoHead';
import { PropertyCard } from '../components/PropertyCard';
import { trackEvent } from '../utils/api';
import { isPlot, plotDisplay, plotMatches, availableUnits, UNIT_LABELS } from '../utils/units';

// /feature-projects lists only what the admin chose; /all-projects is the full catalogue.
export const FeatureProjectsPage = ({ showAll = false }) => {
  const { properties, siteContent, loading, compareList, toggleCompare, areaUnit, setAreaUnit } = useSite();
  const { search: query } = useLocation();
  const listed = useMemo(() => {
    if (showAll) return properties || [];
    return (properties || [])
      .filter((p) => p.featured && p.featuredVisible !== false)
      .sort((a, b) => (a.featuredOrder || 0) - (b.featuredOrder || 0))
      .slice(0, siteContent?.featuredSettings?.maxItems || 6);
  }, [showAll, properties, siteContent]);
  const path = showAll ? '/all-projects' : '/feature-projects';
  const heading = showAll ? 'All Projects' : siteContent?.pageText?.projectsBannerTitle || 'Feature Projects';
  const [searchParams, setSearchParams] = useSearchParams();

  const [location, setLocation] = useState(searchParams.get('location') || 'All');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [status, setStatus] = useState(searchParams.get('status') || 'All');
  const [builder, setBuilder] = useState(searchParams.get('builder') || 'All');
  const [bedrooms, setBedrooms] = useState('All');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || 'All');
  const [sort, setSort] = useState('newest');
  const [plotFrom, setPlotFrom] = useState(searchParams.get('minPlot') || '');
  const [plotTo, setPlotTo] = useState(searchParams.get('maxPlot') || '');
  const units = availableUnits(siteContent?.measurement);
  const plotUnit = units.includes(areaUnit) ? areaUnit : 'sqyd';
  const plotFiltered = Boolean(plotFrom || plotTo);
  const hasPlots = useMemo(() => listed.some((p) => isPlot(p.category) && p.plotSize), [listed]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  useEffect(() => {
    trackEvent('page_view');
  }, []);

  // Menu links change the address while this page is open, so follow it.
  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setCategory(searchParams.get('category') || 'All');
    setStatus(searchParams.get('status') || 'All');
    setBuilder(searchParams.get('builder') || 'All');
    setLocation(searchParams.get('location') || 'All');
    setMaxPrice(searchParams.get('maxPrice') || 'All');
    setPlotFrom(searchParams.get('minPlot') || '');
    setPlotTo(searchParams.get('maxPlot') || '');
  }, [searchParams]);

  useEffect(() => {
    setPage(1);
  }, [search, category, status, builder, location, bedrooms, maxPrice, sort, plotFrom, plotTo, plotUnit]);

  const categories = useMemo(() => {
    const fromContent = (siteContent?.categories || []).map((c) => c.name);
    return ['All', ...Array.from(new Set(fromContent))];
  }, [siteContent]);

  const statuses = useMemo(() => {
    const set = new Set(listed.map((p) => p.status).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [listed]);

  const builders = useMemo(() => {
    const set = new Set(listed.map((p) => p.builder).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [listed]);

  const locations = useMemo(
    () => ['All', ...[...new Set(listed.map((p) => p.location).filter(Boolean))].sort()],
    [listed]
  );

  const filtered = useMemo(() => {
    let list = [...listed];
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title?.toLowerCase().includes(q) ||
          p.location?.toLowerCase().includes(q) ||
          p.builder?.toLowerCase().includes(q) ||
          p.configuration?.toLowerCase().includes(q)
      );
    }
    if (category !== 'All') {
      const norm = category.toLowerCase().replace(/s$/, '');
      list = list.filter((p) => (p.category || '').toLowerCase().replace(/s$/, '') === norm);
    }
    if (location !== 'All') {
      list = list.filter((p) => p.location === location);
    }
    if (status !== 'All') {
      list = list.filter((p) => (p.status || '').toLowerCase() === status.toLowerCase());
    }
    if (builder !== 'All') {
      list = list.filter((p) => (p.builder || '').toLowerCase().includes(builder.toLowerCase()));
    }
    if (bedrooms !== 'All') {
      list = list.filter(
        (p) => String(p.bedrooms) === bedrooms || (p.configuration || '').includes(`${bedrooms}BHK`)
      );
    }
    if (maxPrice !== 'All') {
      const limitLakhs = Number(maxPrice);
      list = list.filter((p) => (p.priceNumericLakhs || 0) <= limitLakhs);
    }

    if (plotFiltered) {
      list = list.filter((p) => isPlot(p.category) && plotMatches(p, plotFrom, plotTo, plotUnit, siteContent?.measurement));
    }

    if (sort === 'price_asc') list.sort((a, b) => (a.priceNumericLakhs || 0) - (b.priceNumericLakhs || 0));
    else if (sort === 'price_desc') list.sort((a, b) => (b.priceNumericLakhs || 0) - (a.priceNumericLakhs || 0));

    return list;
  }, [listed, search, category, status, builder, location, bedrooms, maxPrice, sort, plotFiltered, plotFrom, plotTo, plotUnit, siteContent]);

  const PAGE_SIZE = 12;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const goToPage = (next) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const compareItems = useMemo(
    () => (properties || []).filter((p) => compareList.includes(p._id)),
    [properties, compareList]
  );

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setStatus('All');
    setBuilder('All');
    setBedrooms('All');
    setLocation('All');
    setMaxPrice('All');
    setSort('newest');
    setPlotFrom('');
    setPlotTo('');
    setSearchParams({});
  };

  // Older links that filtered this page now belong to the full catalogue.
  if (!showAll && query) return <Navigate to={`/all-projects${query}`} replace />;

  return (
    <>
      <SeoHead
        title={`${showAll ? 'All Projects' : 'Feature Projects'} | Sunlight Realtors — Verified Properties in Gurugram & Sohna`}
        description="Browse all verified residential apartments, luxury builder floors, and new launch projects in Gurugram, Manesar, and Sohna."
        path={path}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: showAll ? 'All Projects' : 'Feature Projects', path },
        ]}
      />

      {/* Compact Page Banner */}
      <section className="bg-[#0B1E4B] text-white py-12 border-b-4 border-[#F39C12]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold font-heading">{heading}</h1>
          <p className="mt-3 text-sm text-slate-300 max-w-2xl mx-auto">{siteContent?.pageText?.projectsBannerText}</p>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="bg-[#F8F9FA] border-b border-slate-200 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search project, sector, or builder..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Property Types' : cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
              >
                {statuses.map((st) => (
                  <option key={st} value={st}>
                    {st === 'All' ? 'All Status' : st}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
              >
                <option value="All">Any Budget</option>
                <option value="150">Up to ₹1.50 Cr</option>
                <option value="200">Up to ₹2.00 Cr</option>
                <option value="250">Up to ₹2.50 Cr</option>
                <option value="350">Up to ₹3.50 Cr</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
              >
                <option value="newest">{showAll ? 'Newest First' : 'Featured Order'}</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0B1E4B]">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#F39C12]" />
                Showing {filtered.length} of {listed.length} properties
              </span>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                aria-label="Location"
                className="px-2.5 py-1 bg-white border border-slate-300 rounded text-xs max-w-[220px]"
              >
                {locations.map((l) => (
                  <option key={l} value={l}>
                    {l === 'All' ? 'Location: All' : l}
                  </option>
                ))}
              </select>
              <select
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-300 rounded text-xs"
              >
                <option value="All">Bedrooms: Any</option>
                <option value="2">2 BHK</option>
                <option value="3">3 BHK</option>
                <option value="4">4 BHK</option>
              </select>
              <select
                value={builder}
                onChange={(e) => setBuilder(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-300 rounded text-xs"
              >
                {builders.map((b) => (
                  <option key={b} value={b}>
                    {b === 'All' ? 'Builder: All' : b}
                  </option>
                ))}
              </select>
              {(hasPlots || plotFiltered) && (
                <fieldset className="inline-flex flex-wrap items-center gap-1.5">
                  <legend className="sr-only">Plot size range</legend>
                  <span aria-hidden="true">Plot size:</span>
                  {[['From', plotFrom, setPlotFrom], ['To', plotTo, setPlotTo]].map(([label, value, set]) => (
                    <input
                      key={label}
                      type="number"
                      min="0"
                      inputMode="decimal"
                      value={value}
                      onChange={(e) => set(e.target.value)}
                      placeholder={label}
                      aria-label={`Plot size ${label.toLowerCase()}`}
                      className="w-20 px-2 py-1 bg-white border border-slate-300 rounded text-xs"
                    />
                  ))}
                  <select
                    value={plotUnit}
                    onChange={(e) => setAreaUnit(e.target.value)}
                    aria-label="Plot size unit"
                    className="px-2 py-1 bg-white border border-slate-300 rounded text-xs"
                  >
                    {units.map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
                  </select>
                </fieldset>
              )}
              {(search || category !== 'All' || status !== 'All' || builder !== 'All' || location !== 'All' || bedrooms !== 'All' || maxPrice !== 'All' || plotFiltered) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[#F39C12] hover:underline font-semibold inline-flex items-center gap-1"
                >
                  <X className="w-3 h-3" /> Reset Filters
                </button>
              )}
            </div>

            {compareItems.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCompareModal(true)}
                className="bg-[#0B1E4B] text-white px-3 py-1.5 rounded text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#F39C12]" />
                Compare ({compareItems.length})
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 3-Column Property Grid */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-96 bg-slate-100 animate-pulse rounded-md" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 bg-[#F8F9FA] rounded-lg border border-slate-200">
              <p className="text-lg font-semibold text-[#0B1E4B]">No matching properties found</p>
              <p className="text-sm text-slate-500 mt-1">Try adjusting your search keywords or budget filter.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 bg-[#F39C12] text-white px-5 py-2.5 rounded text-sm font-semibold"
              >
                Show All Properties
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visible.map((prop) => (
                <PropertyCard key={prop._id} property={prop} />
              ))}
            </div>
          )}
          {!loading && !showAll && (
            <div className="mt-10 text-center">
              <Link to="/all-projects" className="inline-block bg-[#0B1E4B] hover:bg-[#162F6A] text-white px-6 py-2.5 rounded text-sm font-semibold">
                View All Projects ({(properties || []).length})
              </Link>
            </div>
          )}
          {!loading && pageCount > 1 && (
            <nav aria-label="Pages" className="mt-10 flex flex-wrap items-center justify-center gap-2">
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => goToPage(n)}
                  aria-current={n === currentPage ? 'page' : undefined}
                  className={`w-9 h-9 rounded text-sm font-semibold border ${
                    n === currentPage ? 'bg-[#0B1E4B] border-[#0B1E4B] text-white' : 'border-slate-300 text-[#0B1E4B] hover:bg-[#FDF6EB]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </nav>
          )}
        </div>
      </section>

      {/* Compare Modal */}
      {showCompareModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full overflow-hidden shadow-2xl">
            <div className="bg-[#0B1E4B] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold font-heading">Property Comparison</h3>
              <button type="button" onClick={() => setShowCompareModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="py-2 pr-4 text-slate-500">Feature</th>
                    {compareItems.map((item) => (
                      <th key={item._id} className="py-2 px-3 text-[#0B1E4B] font-bold">
                        <Link to={`/property/${item.slug}`} className="hover:text-[#F39C12]">
                          {item.title}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-slate-600">Price</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="py-2.5 px-3 font-semibold text-[#F39C12]">
                        {i.priceDisplay}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-slate-600">Location</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="py-2.5 px-3">
                        {i.location}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-slate-600">Category</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="py-2.5 px-3">
                        {i.category}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-slate-600">Configuration / Plot Size</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="py-2.5 px-3">
                        {isPlot(i.category)
                          ? plotDisplay(i, areaUnit, siteContent?.measurement).text
                          : i.configuration || `${i.bedrooms} BHK`}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-slate-600">Status</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="py-2.5 px-3">
                        {i.status}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-slate-600">Action</td>
                    {compareItems.map((i) => (
                      <td key={i._id} className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => toggleCompare(i._id)}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
