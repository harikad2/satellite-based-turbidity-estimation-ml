// KRISHNA DISTRICT WATER TURBIDITY MONITORING
// Enhanced Water Detection + Turbidity Analysis + Consistency Analysis

var districts = ee.FeatureCollection('FAO/GAUL/2015/level2');
var krishnaDistrict = districts.filter(ee.Filter.and(
  ee.Filter.eq('ADM1_NAME', 'Andhra Pradesh'),
  ee.Filter.eq('ADM2_NAME', 'Krishna')
));
var roi = krishnaDistrict.geometry();

Map.centerObject(roi, 10);
Map.addLayer(roi, {color: 'black', fillColor: '00000000'}, 'Krishna District Boundary', true, 0.9);

var empty = ee.Image().byte();
var outline = empty.paint({featureCollection: krishnaDistrict, color: 1, width: 3});
Map.addLayer(outline, {palette: ['#000000']}, 'Krishna District Outline');

print('=== WATER TURBIDITY MONITORING - KRISHNA DISTRICT ===');
print('Area (sq km):', roi.area().divide(1e6));
print('Perimeter (km):', roi.perimeter().divide(1000));
print('');

// CREATE LEGEND
var legend = ui.Panel({style: {position: 'bottom-left', padding: '8px 15px', backgroundColor: 'white'}});
var legendTitle = ui.Label({value: 'Water Turbidity Classification', style: {fontWeight: 'bold', fontSize: '16px', margin: '0 0 8px 0'}});
legend.add(legendTitle);

var makeRow = function(color, name) {
  var colorBox = ui.Label({style: {backgroundColor: color, padding: '8px', margin: '0 8px 4px 0'}});
  var description = ui.Label({value: name, style: {margin: '0 0 4px 6px'}});
  return ui.Panel({widgets: [colorBox, description], layout: ui.Panel.Layout.Flow('horizontal')});
};

legend.add(makeRow('#D3D3D3', 'Land Area'));
legend.add(makeRow('#006FD6', 'Clean Water (Low Turbidity)'));
legend.add(makeRow('#FFD700', 'Moderate Turbidity'));
legend.add(makeRow('#FF6B35', 'High Turbidity'));
Map.add(legend);

// CREATE INFO PANEL
var infoPanel = ui.Panel({style: {position: 'top-right', padding: '8px 12px', backgroundColor: 'white', width: '280px'}});
infoPanel.add(ui.Label({value: 'Water Turbidity Monitoring', style: {fontWeight: 'bold', fontSize: '18px', margin: '0 0 8px 0', color: '#2c3e50'}}));
infoPanel.add(ui.Label({value: 'Enhanced Water Detection', style: {fontSize: '13px', margin: '0 0 10px 0', color: '#7f8c8d', fontStyle: 'italic'}}));
infoPanel.add(ui.Label({value: '━━━━━━━━━━━━━━━━━━━━━━━━━━━━', style: {margin: '5px 0', color: '#bdc3c7'}}));

infoPanel.add(ui.Label({value: '📍 Study Area: Krishna District, AP', style: {fontSize: '12px', margin: '4px 0'}}));
infoPanel.add(ui.Label({value: '🛰️ Data Source: Sentinel-2 SR', style: {fontSize: '12px', margin: '4px 0'}}));
infoPanel.add(ui.Label({value: '📅 Analysis Period: 2018-2024', style: {fontSize: '12px', margin: '4px 0'}}));
infoPanel.add(ui.Label({value: '🔍 Resolution: 10m', style: {fontSize: '12px', margin: '4px 0'}}));

infoPanel.add(ui.Label({value: '━━━━━━━━━━━━━━━━━━━━━━━━━━━━', style: {margin: '8px 0 5px 0', color: '#bdc3c7'}}));
infoPanel.add(ui.Label({value: 'Water Detection Filters:', style: {fontWeight: 'bold', fontSize: '13px', margin: '6px 0 4px 0'}}));
infoPanel.add(ui.Label({value: '✓ MNDWI threshold (>0.15)', style: {fontSize: '12px', margin: '2px 0 2px 8px'}}));
infoPanel.add(ui.Label({value: '✓ NDWI supporting filter', style: {fontSize: '12px', margin: '2px 0 2px 8px'}}));
infoPanel.add(ui.Label({value: '✓ NIR threshold (exclude veg)', style: {fontSize: '12px', margin: '2px 0 2px 8px'}}));
infoPanel.add(ui.Label({value: '✓ NDVI filter (vegetation)', style: {fontSize: '12px', margin: '2px 0 2px 8px'}}));
infoPanel.add(ui.Label({value: '✓ Slope filter (<5°)', style: {fontSize: '12px', margin: '2px 0 2px 8px'}}));

infoPanel.add(ui.Label({value: '━━━━━━━━━━━━━━━━━━━━━━━━━━━━', style: {margin: '8px 0 5px 0', color: '#bdc3c7'}}));
infoPanel.add(ui.Label({value: 'Turbidity Classification:', style: {fontWeight: 'bold', fontSize: '13px', margin: '6px 0 4px 0'}}));
infoPanel.add(ui.Label({value: '• Clean: NDTI < 0.1', style: {fontSize: '11px', margin: '2px 0 2px 8px', color: '#006FD6'}}));
infoPanel.add(ui.Label({value: '• Moderate: 0.1 ≤ NDTI < 0.3', style: {fontSize: '11px', margin: '2px 0 2px 8px', color: '#FFD700'}}));
infoPanel.add(ui.Label({value: '• High: NDTI ≥ 0.3', style: {fontSize: '11px', margin: '2px 0 2px 8px', color: '#FF6B35'}}));
Map.add(infoPanel);

// LOAD DEM FOR SLOPE FILTERING
var dem = ee.Image('USGS/SRTMGL1_003').select('elevation');
var slope = ee.Terrain.slope(dem);

// LOAD SENTINEL-2 DATA
var startDate = '2018-01-01';
var endDate = '2024-12-31';
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED').filterBounds(roi).filterDate(startDate, endDate);
var s2Clouds = ee.ImageCollection('COPERNICUS/S2_CLOUD_PROBABILITY').filterBounds(roi).filterDate(startDate, endDate);

var join = ee.Join.inner();
var filter = ee.Filter.equals({leftField: 'system:index', rightField: 'system:index'});
var joined = join.apply(s2, s2Clouds, filter);

var s2WithCloud = ee.ImageCollection(joined.map(function(feature) {
  var img = ee.Image(feature.get('primary'));
  var cloud = ee.Image(feature.get('secondary')).select('probability');
  return img.addBands(cloud.rename('cloud_prob'));
}));

function maskClouds(image) {
  var cloudProb = image.select('cloud_prob');
  var cloudMask = cloudProb.lt(40);
  var bands = ['B2','B3','B4','B8','B11'];
  var masked = image.select(bands).updateMask(cloudMask).divide(10000);
  return masked.copyProperties(image, ['system:time_start']);
}

var s2Masked = s2WithCloud.map(maskClouds);

// LOAD JRC GLOBAL SURFACE WATER (Baseline Reference)
var jrc = ee.Image('JRC/GSW1_4/GlobalSurfaceWater');
var waterOccurrence = jrc.select('occurrence').clip(roi);
Map.addLayer(waterOccurrence.mask(waterOccurrence.gt(50)), {min: 50, max: 100, palette: ['white', '#006FD6']}, 'JRC Water Baseline (>50% occurrence)', false);

var years = [2018, 2020, 2022, 2024];
var allYearsData = [];
var processedYears = 0;

// Optimized visualization parameters
var trueColorViz = {bands: ['B4','B3','B2'], min: 0, max: 0.3, gamma: 1.2};

// Storage for turbidity classes by year
var turbidityClasses = {};

// ENHANCED WATER DETECTION FUNCTION
function detectWater(composite) {
  var ndwi = composite.normalizedDifference(['B3', 'B8']).rename('NDWI');
  var mndwi = composite.normalizedDifference(['B3', 'B11']).rename('MNDWI');
  var ndvi = composite.normalizedDifference(['B8', 'B4']).rename('NDVI');
  var nir = composite.select('B8');
  
  var mndwiMask = mndwi.gt(0.15);
  var ndwiMask = ndwi.gt(-0.1);
  var nirMask = nir.lt(0.15);
  var ndviMask = ndvi.lt(0.3);
  var slopeMask = slope.lt(5);
  var mndwiNdviMask = mndwi.gt(ndvi);
  
  var waterMask = mndwiMask.and(ndwiMask).and(nirMask).and(ndviMask).and(slopeMask).and(mndwiNdviMask);
  var jrcMask = waterOccurrence.gt(20);
  var relaxedMask = mndwi.gt(0.1).and(ndwi.gt(-0.15)).and(nirMask).and(jrcMask);
  var finalWaterMask = waterMask.or(relaxedMask);
  
  return finalWaterMask;
}

// TURBIDITY ANALYSIS LOOP
years.forEach(function(year) {
  var start = ee.Date.fromYMD(year, 1, 1);
  var end = year === 2024 ? ee.Date('2024-11-16') : ee.Date.fromYMD(year, 12, 31);
  
  var yearImages = s2Masked.filterDate(start, end).filterBounds(roi);
  var imageCount = yearImages.size();
  
  var composite = yearImages.median().clip(roi);
  
  // ADD COMPOSITE TRUE COLOR IMAGE
  Map.addLayer(composite, trueColorViz, 'Composite Image ' + year, false);

  // CALCULATE INDICES
  var ndti = composite.normalizedDifference(['B4', 'B3']).rename('NDTI');
  
  // ENHANCED WATER DETECTION
  var waterMask = detectWater(composite);
  
  // Apply water mask to turbidity
  var turbidityMasked = ndti.updateMask(waterMask);
  
  // Create classification: 0=Land, 1=Clean, 2=Moderate, 3=High
  var turbidityClass = ee.Image(0)
    .where(waterMask.and(turbidityMasked.lt(0.1)), 1)
    .where(waterMask.and(turbidityMasked.gte(0.1)).and(turbidityMasked.lt(0.3)), 2)
    .where(waterMask.and(turbidityMasked.gte(0.3)), 3)
    .clip(roi);
  
  // Store for consistency analysis
  turbidityClasses[year] = turbidityClass;
  
  // VISUALIZATION: Land + Water Turbidity
  var palette = ['#D3D3D3', '#006FD6', '#FFD700', '#FF6B35'];
  Map.addLayer(turbidityClass, {min: 0, max: 3, palette: palette}, 'Turbidity Classification ' + year, year === 2024);
  
  // EXPORT AS VIEWABLE RGB
  var turbidityVis = turbidityClass.visualize({min: 0, max: 3, palette: palette});
  Export.image.toDrive({
    image: turbidityVis,
    description: 'Turbidity_Map_' + year,
    fileNamePrefix: 'Turbidity_Map_' + year,
    region: roi,
    scale: 10,
    maxPixels: 1e13,
    crs: 'EPSG:4326'
  });
  
  // EXPORT COMPOSITE IMAGE
  var compositeVis = composite.visualize(trueColorViz);
  Export.image.toDrive({
    image: compositeVis,
    description: 'Composite_TrueColor_' + year,
    fileNamePrefix: 'Composite_TrueColor_' + year,
    region: roi,
    scale: 10,
    maxPixels: 1e13,
    crs: 'EPSG:4326'
  });

  // AREA CALCULATION
  var scale = 100;
  var pixelAreaInKm2 = (scale * scale) / 1e6;
  
  var waterCleanPixels = turbidityClass.eq(1).reduceRegion({
    reducer: ee.Reducer.sum(), geometry: roi, scale: scale, maxPixels: 1e10, bestEffort: true, tileScale: 4
  }).get('constant');
  
  var waterModPixels = turbidityClass.eq(2).reduceRegion({
    reducer: ee.Reducer.sum(), geometry: roi, scale: scale, maxPixels: 1e10, bestEffort: true, tileScale: 4
  }).get('constant');
  
  var waterHighPixels = turbidityClass.eq(3).reduceRegion({
    reducer: ee.Reducer.sum(), geometry: roi, scale: scale, maxPixels: 1e10, bestEffort: true, tileScale: 4
  }).get('constant');
  
  var cleanWaterArea = ee.Number(waterCleanPixels).multiply(pixelAreaInKm2);
  var modWaterArea = ee.Number(waterModPixels).multiply(pixelAreaInKm2);
  var highWaterArea = ee.Number(waterHighPixels).multiply(pixelAreaInKm2);
  var totalWaterArea = cleanWaterArea.add(modWaterArea).add(highWaterArea);
  
  // TURBIDITY STATISTICS
  var turbidityStats = turbidityMasked.reduceRegion({
    reducer: ee.Reducer.mean().combine({reducer2: ee.Reducer.median(), sharedInputs: true})
             .combine({reducer2: ee.Reducer.min(), sharedInputs: true})
             .combine({reducer2: ee.Reducer.max(), sharedInputs: true}),
    geometry: roi,
    scale: 100,
    maxPixels: 1e10,
    bestEffort: true,
    tileScale: 4
  });
  
  var meanNDTI = turbidityStats.get('NDTI_mean');
  var medianNDTI = turbidityStats.get('NDTI_median');
  var minNDTI = turbidityStats.get('NDTI_min');
  var maxNDTI = turbidityStats.get('NDTI_max');
  
  // STORE DATA
  var yearData = ee.Dictionary({
    'year': year,
    'imageCount': imageCount,
    'cleanWater': cleanWaterArea,
    'moderateWater': modWaterArea,
    'highTurbidity': highWaterArea,
    'totalWater': totalWaterArea,
    'meanNDTI': meanNDTI,
    'medianNDTI': medianNDTI,
    'minNDTI': minNDTI,
    'maxNDTI': maxNDTI
  });
  
  yearData.evaluate(function(data) {
    allYearsData.push(data);
    processedYears++;
    
    if (processedYears === years.length) {
      print('\n=== WATER TURBIDITY ANALYSIS SUMMARY (2018-2024) ===');
      allYearsData.sort(function(a, b) { return a.year - b.year; });
      
      // IMAGE COUNT TABLE
      print('\n📊 SENTINEL-2 IMAGE COUNT BY YEAR');
      print('Year   Images Used   Data Availability');
      print('----   -----------   -----------------');
      for (var i = 0; i < allYearsData.length; i++) {
        var d = allYearsData[i];
        var yearStr = String(d.year);
        var imgStr = String(d.imageCount);
        var statusStr = d.imageCount > 500 ? 'Excellent' : (d.imageCount > 200 ? 'Good' : 'Fair');
        while (yearStr.length < 7) yearStr += ' ';
        while (imgStr.length < 14) imgStr += ' ';
        print(yearStr + imgStr + statusStr);
      }
      print('');
      
      // WATER EXTENT BY TURBIDITY LEVEL
      print('\n💧 WATER EXTENT BY TURBIDITY LEVEL');
      for (i = 0; i < allYearsData.length; i++) {
         d = allYearsData[i];
        var total = d.totalWater;
        print('\n--- Year ' + d.year + ' ---');
        print('  🔵 Clean Water:      ' + d.cleanWater.toFixed(2) + ' km² (' + ((d.cleanWater/total)*100).toFixed(1) + '%)');
        print('  🟡 Moderate:         ' + d.moderateWater.toFixed(2) + ' km² (' + ((d.moderateWater/total)*100).toFixed(1) + '%)');
        print('  🟠 High Turbidity:   ' + d.highTurbidity.toFixed(2) + ' km² (' + ((d.highTurbidity/total)*100).toFixed(1) + '%)');
        print('  📏 Total Water:      ' + total.toFixed(2) + ' km²');
      }
      print('');
      
      // TURBIDITY STATISTICS
      print('\n📊 TURBIDITY STATISTICS (NDTI VALUES)');
      print('Year   Mean NDTI   Median NDTI   Min NDTI   Max NDTI');
      print('----   ---------   -----------   --------   --------');
      for (i = 0; i < allYearsData.length; i++) {
         d = allYearsData[i];
         yearStr = String(d.year);
        var meanStr = String(d.meanNDTI.toFixed(3));
        var medStr = String(d.medianNDTI.toFixed(3));
        var minStr = String(d.minNDTI.toFixed(3));
        var maxStr = String(d.maxNDTI.toFixed(3));
        while (yearStr.length < 7) yearStr += ' ';
        while (meanStr.length < 12) meanStr += ' ';
        while (medStr.length < 14) medStr += ' ';
        while (minStr.length < 11) minStr += ' ';
        print(yearStr + meanStr + medStr + minStr + maxStr);
      }
      print('');
      
      // VISUALIZATION CHARTS
      var waterExtentData = [['Year', 'Clean Water', 'Moderate', 'High Turbidity']];
      for (i = 0; i < allYearsData.length; i++) {
        waterExtentData.push([
          allYearsData[i].year.toString(),
          allYearsData[i].cleanWater,
          allYearsData[i].moderateWater,
          allYearsData[i].highTurbidity
        ]);
      }
      
      var waterChart = ui.Chart(waterExtentData).setChartType('AreaChart').setOptions({
        title: '💧 Water Turbidity Area Changes Over Time',
        vAxis: {title: 'Area (sq km)', titleTextStyle: {bold: true, fontSize: 14}, gridlines: {color: '#e0e0e0'}},
        hAxis: {title: 'Year', titleTextStyle: {bold: true, fontSize: 14}},
        isStacked: false,
        series: {
          0: {color: '#006FD6', areaOpacity: 0.3, lineWidth: 2}, 
          1: {color: '#FFD700', areaOpacity: 0.3, lineWidth: 2}, 
          2: {color: '#FF6B35', areaOpacity: 0.3, lineWidth: 2}
        },
        legend: {position: 'top', textStyle: {fontSize: 13, bold: true}},
        chartArea: {width: '75%', height: '65%'}, 
        height: 500, 
        width: 800, 
        backgroundColor: '#f8f9fa',
        pointSize: 6,
        curveType: 'function'
      });
      print(waterChart);
      
      var turbidityTrendData = [['Year', 'Mean NDTI', 'Median NDTI']];
      for (i = 0; i < allYearsData.length; i++) {
        turbidityTrendData.push([
          allYearsData[i].year.toString(),
          allYearsData[i].meanNDTI,
          allYearsData[i].medianNDTI
        ]);
      }
      
      var turbidityChart = ui.Chart(turbidityTrendData).setChartType('LineChart').setOptions({
        title: '📈 Turbidity Trend Over Time (NDTI Index)',
        vAxis: {title: 'NDTI Value', titleTextStyle: {bold: true, fontSize: 14}, gridlines: {color: '#e0e0e0'}},
        hAxis: {title: 'Year', titleTextStyle: {bold: true, fontSize: 14}},
        series: {0: {color: '#FF6B35', lineWidth: 3}, 1: {color: '#FFD700', lineWidth: 3, lineDashStyle: [4, 4]}},
        legend: {position: 'top', textStyle: {fontSize: 13, bold: true}},
        chartArea: {width: '75%', height: '65%'}, height: 500, width: 800, backgroundColor: '#f8f9fa',
        pointSize: 7
      });
      print(turbidityChart);
     
      print('\n✅ Analysis Complete! Check Tasks tab for exports.');
      print('📁 Exports: Turbidity maps + Composite images (all viewable in Drive!)');
    }
  });
});

print('Processing turbidity analysis with composite images...');