// KRISHNA DISTRICT LULC CLASSIFICATION & ANALYSIS
var districts = ee.FeatureCollection('FAO/GAUL/2015/level2');
var krishnaDistrict = districts.filter(ee.Filter.and(
  ee.Filter.eq('ADM1_NAME', 'Andhra Pradesh'),
  ee.Filter.eq('ADM2_NAME', 'Krishna')
));
var roi = krishnaDistrict.geometry();

Map.centerObject(roi, 10);
Map.addLayer(roi, {color: 'black', fillColor: '00000000'}, 'Krishna District Boundary', true, 0.8);

var empty = ee.Image().byte();
var outline = empty.paint({featureCollection: krishnaDistrict, color: 1, width: 3});
Map.addLayer(outline, {palette: ['black']}, 'Krishna District Outline');

print('=== REGION OF INTEREST - KRISHNA DISTRICT ===');
print('Area (sq km):', roi.area().divide(1e6));
print('Perimeter (km):', roi.perimeter().divide(1000));
print('');

// CREATE LEGEND
var legend = ui.Panel({style: {position: 'bottom-left', padding: '8px 15px', backgroundColor: 'white'}});
var legendTitle = ui.Label({value: 'LULC Classification Legend', style: {fontWeight: 'bold', fontSize: '16px', margin: '0 0 8px 0', padding: '0'}});
legend.add(legendTitle);

var makeRow = function(color, name) {
  var colorBox = ui.Label({style: {backgroundColor: color, padding: '8px', margin: '0 8px 4px 0'}});
  var description = ui.Label({value: name, style: {margin: '0 0 4px 6px'}});
  return ui.Panel({widgets: [colorBox, description], layout: ui.Panel.Layout.Flow('horizontal')});
};

legend.add(makeRow('#1E88E5', 'Water Bodies'));
legend.add(makeRow('#43A047', 'Land/Vegetation'));
legend.add(makeRow('#8B4513', 'Residential/Urban'));
Map.add(legend);

// CREATE INFO PANEL
var infoPanel = ui.Panel({style: {position: 'top-right', padding: '8px 12px', backgroundColor: 'white', width: '280px'}});
var titleLabel = ui.Label({value: 'Krishna District LULC Analysis', style: {fontWeight: 'bold', fontSize: '18px', margin: '0 0 8px 0', color: '#2c3e50'}});
infoPanel.add(titleLabel);
var subtitleLabel = ui.Label({value: 'Using Random Forest Classification', style: {fontSize: '13px', margin: '0 0 10px 0', color: '#7f8c8d', fontStyle: 'italic'}});
infoPanel.add(subtitleLabel);
var divider1 = ui.Label({value: '━━━━━━━━━━━━━━━━━━━━━━━━━━━━', style: {margin: '5px 0', color: '#bdc3c7'}});
infoPanel.add(divider1);

infoPanel.add(ui.Label({value: '📍 Study Area: Krishna District, AP', style: {fontSize: '12px', margin: '4px 0'}}));
infoPanel.add(ui.Label({value: '🛰️ Data Source: Sentinel-2 SR', style: {fontSize: '12px', margin: '4px 0'}}));
infoPanel.add(ui.Label({value: '📅 Analysis Period: 2018-2024', style: {fontSize: '12px', margin: '4px 0'}}));
infoPanel.add(ui.Label({value: '🔍 Resolution: 10m', style: {fontSize: '12px', margin: '4px 0'}}));

var divider2 = ui.Label({value: '━━━━━━━━━━━━━━━━━━━━━━━━━━━━', style: {margin: '8px 0 5px 0', color: '#bdc3c7'}});
infoPanel.add(divider2);
var classesLabel = ui.Label({value: 'Classification Classes:', style: {fontWeight: 'bold', fontSize: '13px', margin: '6px 0 4px 0'}});
infoPanel.add(classesLabel);
infoPanel.add(ui.Label({value: '• Water Bodies', style: {fontSize: '12px', margin: '2px 0 2px 8px', color: '#1E88E5'}}));
infoPanel.add(ui.Label({value: '• Land/Vegetation', style: {fontSize: '12px', margin: '2px 0 2px 8px', color: '#43A047'}}));
infoPanel.add(ui.Label({value: '• Residential/Urban', style: {fontSize: '12px', margin: '2px 0 2px 8px', color: '#8B4513'}}));

var divider3 = ui.Label({value: '━━━━━━━━━━━━━━━━━━━━━━━━━━━━', style: {margin: '8px 0 5px 0', color: '#bdc3c7'}});
infoPanel.add(divider3);
infoPanel.add(ui.Label({value: '⚙️ Method: Random Forest (200 trees)', style: {fontSize: '11px', margin: '4px 0', color: '#34495e'}}));
infoPanel.add(ui.Label({value: '📊 Indices: NDVI, MNDWI, NDBI', style: {fontSize: '11px', margin: '4px 0', color: '#34495e'}}));
infoPanel.add(ui.Label({value: '✓ Accuracy Assessment: Included', style: {fontSize: '11px', margin: '4px 0', color: '#34495e'}}));
Map.add(infoPanel);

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
  var bands = ['B2','B3','B4','B8','B11','B12'];
  var masked = image.select(bands).updateMask(cloudMask).divide(10000);
  return masked.copyProperties(image, ['system:time_start']);
}

var s2Masked = s2WithCloud.map(maskClouds);

// VISUALIZE MEDIAN COMPOSITE
var seasonMasked = s2Masked.filterDate('2023-01-01', '2023-03-31').filterBounds(roi);
var medianImage = seasonMasked.median();
var trueColorViz = {bands: ['B4','B3','B2'], min: 0, max: 0.3, gamma: 1.2};
Map.addLayer(medianImage.clip(roi), trueColorViz, 'Reference: Median Composite (Jan-Mar 2023)', false);

// TRAINING DATA SETUP
var waterFC = ee.FeatureCollection(water).map(function(f){ return f.set('class', 0); });
var nonwaterFC = ee.FeatureCollection(nonwater).map(function(f){ return f.set('class', 1); });
var residentialFC = ee.FeatureCollection(residential).map(function(f){ return f.set('class', 2); });
var trainingPoints = waterFC.merge(nonwaterFC).merge(residentialFC);

Map.addLayer(waterFC, {color: '#1E88E5'}, 'Training: Water', false);
Map.addLayer(nonwaterFC, {color: '#43A047'}, 'Training: Land', false);
Map.addLayer(residentialFC, {color: '#8B4513'}, 'Training: Residential', false);

var bands = ['B2', 'B3', 'B4', 'B8', 'B11', 'B12'];
var years = [2018, 2020, 2022, 2024];
var colorPalette = ['#1E88E5', '#43A047', '#8B4513'];

// Global storage for temporal analysis
var allYearsData = [];
var processedYears = 0;

// CLASSIFICATION & ANALYSIS LOOP
years.forEach(function(year) {
  var start = ee.Date.fromYMD(year, 1, 1);
  var end = year === 2024 ? ee.Date('2024-11-16') : ee.Date.fromYMD(year, 12, 31);
  var yearImages = s2Masked.filterDate(start, end).filterBounds(roi);
  var imageCount = yearImages.size();
  var composite = yearImages.median().clip(roi);

  // ADD COMPOSITE TRUE COLOR IMAGE FOR EACH YEAR
  Map.addLayer(composite, trueColorViz, 'Composite Image ' + year, false);

  // Calculate spectral indices
  var ndvi = composite.normalizedDifference(['B8', 'B4']).rename('NDVI');
  var mndwi = composite.normalizedDifference(['B3', 'B11']).rename('MNDWI');
  var ndbi = composite.normalizedDifference(['B11', 'B8']).rename('NDBI');
  var inputStack = composite.addBands([ndvi, mndwi, ndbi]);
  var allBands = bands.concat(['NDVI', 'MNDWI', 'NDBI']);

  // Sample training data
  var training = inputStack.select(allBands).sampleRegions({
    collection: trainingPoints,
    properties: ['class'],
    scale: 10,
    geometries: false
  });

  // Train/Test split (70/30) - Stratified by class
  var split = 0.7;
  var trainSets = [];
  var testSets = [];
  [0, 1, 2].forEach(function(cls) {
    var samples = training.filter(ee.Filter.eq('class', cls)).randomColumn('random');
    trainSets.push(samples.filter(ee.Filter.lt('random', split)));
    testSets.push(samples.filter(ee.Filter.gte('random', split)));
  });
  var trainSet = ee.FeatureCollection(trainSets).flatten();
  var testSet = ee.FeatureCollection(testSets).flatten();

  // Train Random Forest Classifier
  var classifier = ee.Classifier.smileRandomForest({
    numberOfTrees: 200,
    variablesPerSplit: null,
    minLeafPopulation: 1,
    bagFraction: 0.5,
    maxNodes: null,
    seed: 42
  }).train({
    features: trainSet,
    classProperty: 'class',
    inputProperties: allBands
  });

  var classified = inputStack.select(allBands).classify(classifier).clip(roi);

  // Visualization
  Map.addLayer(classified, {min: 0, max: 2, palette: colorPalette}, 'RFA Classification ' + year, year === 2024);
  
  // Add validation layers for 2024
  if (year === 2024) {
    Map.addLayer(composite.clip(roi), trueColorViz, '🔍 True Color for Validation', false);
    Map.addLayer(classified.eq(0).selfMask(), {palette: ['#1E88E5']}, '🔍 Water Bodies Only', false);
    Map.addLayer(classified.eq(1).selfMask(), {palette: ['#43A047']}, '🔍 Land/Vegetation Only', false);
    Map.addLayer(classified.eq(2).selfMask(), {palette: ['#8B4513']}, '🔍 Residential Only', false);
  }

  // Export classification as viewable RGB
  var visParams = {min: 0, max: 2, palette: colorPalette};
  var visualized = classified.visualize(visParams);
  
  Export.image.toDrive({
    image: visualized,
    description: 'RFA_Classification_' + year,
    fileNamePrefix: 'RFA_Classification_' + year,
    region: roi,
    scale: 10,
    maxPixels: 1e13,
    crs: 'EPSG:4326'
  });

  // Area calculation
  var scale = 100;
  var pixelAreaInKm2 = (scale * scale) / 1e6;
  
  var waterPixels = classified.eq(0).reduceRegion({
    reducer: ee.Reducer.sum(), geometry: roi, scale: scale, maxPixels: 1e10, bestEffort: true, tileScale: 4
  }).get('classification');
  
  var landPixels = classified.eq(1).reduceRegion({
    reducer: ee.Reducer.sum(), geometry: roi, scale: scale, maxPixels: 1e10, bestEffort: true, tileScale: 4
  }).get('classification');
  
  var resPixels = classified.eq(2).reduceRegion({
    reducer: ee.Reducer.sum(), geometry: roi, scale: scale, maxPixels: 1e10, bestEffort: true, tileScale: 4
  }).get('classification');
  
  var waterAreaKm2 = ee.Number(waterPixels).multiply(pixelAreaInKm2);
  var landAreaKm2 = ee.Number(landPixels).multiply(pixelAreaInKm2);
  var resAreaKm2 = ee.Number(resPixels).multiply(pixelAreaInKm2);
  var totalAreaKm2 = waterAreaKm2.add(landAreaKm2).add(resAreaKm2);

  // Accuracy Assessment
  var testClassification = testSet.classify(classifier);
  var confusionMatrix = testClassification.errorMatrix('class', 'classification');
  var overallAccuracy = confusionMatrix.accuracy();
  var kappa = confusionMatrix.kappa();
  
  var yearData = ee.Dictionary({
    'year': year,
    'waterArea': waterAreaKm2,
    'landArea': landAreaKm2,
    'resArea': resAreaKm2,
    'totalArea': totalAreaKm2,
    'accuracy': overallAccuracy,
    'kappa': kappa,
    'imageCount': imageCount
  });
  
  yearData.evaluate(function(areas) {
    allYearsData.push(areas);
    processedYears++;
    
    if (processedYears === years.length) {
      print('\n=== TEMPORAL ANALYSIS SUMMARY (2018-2024) ===');
      allYearsData.sort(function(a, b) { return a.year - b.year; });
      
      // DATA COLLECTION SUMMARY TABLE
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
      
      // AREA DISTRIBUTION BY YEAR
      print('\n📍 AREA DISTRIBUTION BY YEAR');
      for (i = 0; i < allYearsData.length; i++) {
        var d = allYearsData[i];
        print('\n--- Year ' + d.year + ' ---');
        print('  💧 Water:       ' + d.waterArea.toFixed(2) + ' km² (' + ((d.waterArea / d.totalArea) * 100).toFixed(2) + '%)');
        print('  🌳 Land:        ' + d.landArea.toFixed(2) + ' km² (' + ((d.landArea / d.totalArea) * 100).toFixed(2) + '%)');
        print('  🏘️ Residential: ' + d.resArea.toFixed(2) + ' km² (' + ((d.resArea / d.totalArea) * 100).toFixed(2) + '%)');
        print('  📏 Total:       ' + d.totalArea.toFixed(2) + ' km²');
      }
      print('');
      
      // ACCURACY ASSESSMENT TABLE
      print('\n📊 ACCURACY ASSESSMENT FOR ALL YEARS');
      print('Year   Overall Accuracy   Kappa Coefficient');
      print('----   ----------------   -----------------');
      for (i = 0; i < allYearsData.length; i++) {
        var d = allYearsData[i];
        var yearStr = String(d.year);
        var accStr = String((d.accuracy * 100).toFixed(2)) + '%';
        var kappaStr = String(d.kappa.toFixed(3));
        while (yearStr.length < 7) yearStr += ' ';
        while (accStr.length < 19) accStr += ' ';
        print(yearStr + accStr + kappaStr);
      }
      print('');
      
      // VISUALIZATION 1: LINE CHART
      var chartData = [['Year', 'Water', 'Land', 'Residential']];
      for (i = 0; i < allYearsData.length; i++) {
        chartData.push([allYearsData[i].year.toString(), allYearsData[i].waterArea, allYearsData[i].landArea, allYearsData[i].resArea]);
      }
      
      var temporalChart = ui.Chart(chartData).setChartType('LineChart').setOptions({
        title: '📈 LULC Area Change Over Time (2018-2024)',
        vAxis: {title: 'Area (sq km)', titleTextStyle: {bold: true, fontSize: 14}, gridlines: {color: '#e0e0e0'}, textStyle: {fontSize: 12}},
        hAxis: {title: 'Year', titleTextStyle: {bold: true, fontSize: 14}, textStyle: {fontSize: 12}},
        lineWidth: 4, pointSize: 12,
        series: {0: {color: '#1E88E5', lineDashStyle: [1, 0]}, 1: {color: '#43A047', lineDashStyle: [1, 0]}, 2: {color: '#8B4513', lineDashStyle: [1, 0]}},
        legend: {position: 'top', textStyle: {fontSize: 13, bold: true}, alignment: 'center'},
        chartArea: {width: '75%', height: '65%'}, height: 500, width: 800, backgroundColor: '#f8f9fa', tooltip: {textStyle: {fontSize: 12}}
      });
      print(temporalChart);
      
      // VISUALIZATION 2: STACKED COLUMN CHART
      var barChart = ui.Chart(chartData).setChartType('ColumnChart').setOptions({
        title: '📊 Year-wise LULC Distribution Comparison (2018-2024)',
        vAxis: {title: 'Area (sq km)', titleTextStyle: {bold: true, fontSize: 14}, gridlines: {color: '#e0e0e0'}, textStyle: {fontSize: 12}},
        hAxis: {title: 'Year', titleTextStyle: {bold: true, fontSize: 14}, textStyle: {fontSize: 12}},
        isStacked: true,
        series: {0: {color: '#1E88E5'}, 1: {color: '#43A047'}, 2: {color: '#8B4513'}},
        legend: {position: 'top', textStyle: {fontSize: 13, bold: true}, alignment: 'center'},
        chartArea: {width: '75%', height: '65%'}, height: 500, width: 800, backgroundColor: '#f8f9fa',
        bar: {groupWidth: '70%'}, tooltip: {textStyle: {fontSize: 12}}
      });
      print(barChart);
      
      // Summary table
      print('\n--- SUMMARY TABLE - AREA BY YEAR ---');
      print('Year   Water(km²)   Land(km²)   Residential(km²)  Total');
      print('----   ----------   ---------   ----------------  -----');
      for (i = 0; i < allYearsData.length; i++) {
        var d = allYearsData[i];
        var yearStr = String(d.year);
        var waterStr = String(d.waterArea.toFixed(2));
        var landStr = String(d.landArea.toFixed(2));
        var resStr = String(d.resArea.toFixed(2));
        var totalStr = String(d.totalArea.toFixed(2));
        while (yearStr.length < 6) yearStr += ' ';
        while (waterStr.length < 12) waterStr += ' ';
        while (landStr.length < 12) landStr += ' ';
        while (resStr.length < 17) resStr += ' ';
        print(yearStr + waterStr + landStr + resStr + totalStr);
      }
      print('');
      
      // Change statistics
      var first = allYearsData[0];
      var last = allYearsData[allYearsData.length - 1];
      
      print('\n--- CHANGE ANALYSIS (' + first.year + ' to ' + last.year + ') ---');
      
      var waterChange = last.waterArea - first.waterArea;
      var waterPercent = (waterChange / first.waterArea) * 100;
      var landChange = last.landArea - first.landArea;
      var landPercent = (landChange / first.landArea) * 100;
      var resChange = last.resArea - first.resArea;
      var resPercent = (resChange / first.resArea) * 100;
      
      print('  💧 Water:       ' + waterChange.toFixed(2) + ' km² (' + (waterPercent >= 0 ? '+' : '') + waterPercent.toFixed(2) + '%)');
      print('  🌳 Land:        ' + landChange.toFixed(2) + ' km² (' + (landPercent >= 0 ? '+' : '') + landPercent.toFixed(2) + '%)');
      print('  🏘️ Residential: ' + resChange.toFixed(2) + ' km² (' + (resPercent >= 0 ? '+' : '') + resPercent.toFixed(2) + '%)');
      print('');
      
      var yearsDiff = last.year - first.year;
      print('\n--- AVERAGE ANNUAL RATE OF CHANGE ---');
      print('  💧 Water:       ' + (waterChange / yearsDiff).toFixed(2) + ' km²/year');
      print('  🌳 Land:        ' + (landChange / yearsDiff).toFixed(2) + ' km²/year');
      print('  🏘️ Residential: ' + (resChange / yearsDiff).toFixed(2) + ' km²/year');
      print('');
      
      print('✅ Analysis Complete! Check Tasks panel for exports.');
      print('📥 Exported files: Classification maps for each year (viewable in Google Drive!)');
      print('💡 TIP: Toggle "Composite Image [year]" and "RFA Classification [year]" to compare!');
    }
  });

  // Export accuracy metrics - FIXED VERSION
  var accuracyFeature = ee.Feature(null, {
    'year': year,
    'overall_accuracy': overallAccuracy,
    'kappa': kappa,
    'water_area_sqkm': waterAreaKm2,
    'land_area_sqkm': landAreaKm2,
    'residential_area_sqkm': resAreaKm2,
    'total_area_sqkm': totalAreaKm2,
    'water_percent': waterAreaKm2.divide(totalAreaKm2).multiply(100),
    'land_percent': landAreaKm2.divide(totalAreaKm2).multiply(100),
    'residential_percent': resAreaKm2.divide(totalAreaKm2).multiply(100)
  });

  Export.table.toDrive({
    collection: ee.FeatureCollection([accuracyFeature]),
    description: 'Accuracy_Metrics_' + year,
    fileNamePrefix: 'Accuracy_Metrics_' + year,
    fileFormat: 'CSV'
  });
});

print('Processing complete. Waiting for results...');