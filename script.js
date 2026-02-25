// Width and height of the SVG
const width = 1000;
const height = 600;

// Create the SVG
const svg = d3.select("#map")
    .attr("width", width)
    .attr("height", height);

// Be able to save as SVG
svg.attr("xmlns", "http://www.w3.org/2000/svg");

// Projection and path generator
const projection = d3.geoNaturalEarth1()
    .scale(180)
    .translate([width / 2, height / 2]);

const path = d3.geoPath().projection(projection);

// Load both the GeoJSON and your CSV
Promise.all([
    d3.json("https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson"),
    d3.csv("map.csv"),
    d3.csv("institutions.csv")
]).then(([world, data, inst]) => {

    // Convert CSV into a dictionary: { USA: 172, ARG: 105, ... }
    const members = {};
    data.forEach(d => {
        members[d.Country] = +d.Count;
    });

    // Group institutions by country
    const institutions = {};
    inst.forEach(d => {
        if (!institutions[d.country]) {
            institutions[d.country] = [];
        }
        institutions[d.country].push(d.organisation);
    });

    // Determine max value for color scale
    const maxMembers = d3.max(data, d => +d.Count);

    // Color scale: light orange → deep orange
    const color = d3.scaleSequential()
        .domain([0, maxMembers])
        .interpolator(d3.interpolateOranges);

    // Tooltip
    const tooltip = d3.select("body")
        .append("div")
        .style("position", "absolute")
        .style("background", "white")
        .style("padding", "6px 10px")
        .style("border", "1px solid #ccc")
        .style("border-radius", "4px")
        .style("pointer-events", "none")
        .style("opacity", 0);

    // Info Panel
    const info = d3.select("body")
        .append("div")
        .style("position", "fixed")
        .style("top", "40px")
        .style("right", "40px")
        .style("background", "white")
        .style("padding", "16px 20px")
        .style("border", "1px solid #ccc")
        .style("border-radius", "8px")
        .style("width", "280px")              // slightly wider, still compact
        .style("max-height", "70vh")          // never exceeds 70% of screen height
        .style("overflow-y", "auto")          // scrolls internally if content is long
        .style("font-size", "14px")
        .style("box-shadow", "0 2px 8px rgba(0,0,0,0.15)")
        .style("background-clip", "padding-box")
        .html("<strong>Click a country</strong>");

    // Draw the map
    const countries = svg.selectAll("path")
        .data(world.features)
        .enter()
        .append("path")
        .attr("d", path)
        .attr("fill", d => {
            const code = d.id; // ISO-3 code from GeoJSON
            const value = members[code];
            return value ? color(value) : "#f2f2f2"; // grey for countries with no members
        })
        .attr("stroke", "#333")
        .attr("stroke-width", 0.5)
        .on("mouseover", function (event, d) {
            const code = d.id;
            const value = members[code] || 0;

            tooltip.style("opacity", 1)
                .html(`<strong>${d.properties.name}</strong><br>Members: ${value}`);

            d3.select(this).attr("stroke-width", 1.5);
        })
        .on("mousemove", function (event) {
            tooltip.style("left", event.pageX + 10 + "px")
                .style("top", event.pageY + 10 + "px");
        })
        .on("mouseout", function () {
            tooltip.style("opacity", 0);
            d3.select(this).attr("stroke-width", 0.5);
        })
        .on("click", function (event, d) {
            const code = d.id;
            const value = members[code] || 0;

            const instList = institutions[d.properties.name] || [];

            const instHTML = instList.length
                ? "<ul>" + instList.map(i => `<li>${i}</li>`).join("") + "</ul>"
                : "<em>No institutions listed</em>";

            info.html(`
    <strong>${d.properties.name}</strong><br>
    Members: ${value}<br><br>
    <strong>Institutions:</strong><br>
    ${instHTML}
  `);
        });

    // Zoom & pan
    const zoom = d3.zoom()
        .scaleExtent([1, 8])
        .on("zoom", (event) => {
            countries.attr("transform", event.transform);
        });

    svg.call(zoom);

    // --- Legend ---
    const legendWidth = 300;
    const legendHeight = 12;

    const legendSvg = svg.append("g")
        .attr("transform", `translate(20, ${height - 40})`);

    const legendScale = d3.scaleLinear()
        .domain([0, maxMembers])
        .range([0, legendWidth]);

    const legendAxis = d3.axisBottom(legendScale)
        .tickValues(d3.range(0, maxMembers + 2, 50))
        .tickSize(legendHeight);

    const gradient = svg.append("defs")
        .append("linearGradient")
        .attr("id", "legend-gradient")
        .attr("x1", "0%")
        .attr("x2", "100%");

    gradient.append("stop")
        .attr("offset", "0%")
        .attr("stop-color", color(0));

    gradient.append("stop")
        .attr("offset", "100%")
        .attr("stop-color", color(maxMembers));

    legendSvg.append("rect")
        .attr("width", legendWidth)
        .attr("height", legendHeight)
        .style("fill", "url(#legend-gradient)");

    legendSvg.append("g")
        .attr("transform", `translate(0, ${legendHeight})`)
        .call(legendAxis);

    legendSvg.append("text")
        .attr("x", 0)
        .attr("y", -10)
        .style("font-size", "14px")
        .style("font-weight", "bold")
        .text("ICABR Members");

});


