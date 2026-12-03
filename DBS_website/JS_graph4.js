// Loading the srj file

promise_1 = fetch('proper_SPARQLv9.srj')



// For whatever reason, fetch() will first return a promise (instead of the json file, like a temporary solution)
// Other functions will then use something that doesn't exist, so we need to use .then to wait for fetch to finish
// Output of fetch is a promise (and so is .then()), this is why we have to chain .then() forever

// Note: I define all my promises here (instead of regular chaining) because it allows me to put in test functions without breaking things

promise_2 = promise_1.then(response => response.json())
// Turns srj file into JS object 

promise_2.then(data => console.log(data.results.bindings))
// Data structure: head, results (bindings (array [] of objects {}), nr s - p - o (keys) --> type: 'uri' & value: URI (values)

promise_2.then(data => {
        const bindings = data.results.bindings;  // Contains our triples 

        const RDF_TYPE =
            "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";

        // Helper function: extract the last part of a URI

        // split() returns an array divided by / or # (\/ = /) 
        // Example URI: https://DBS_namespace_penguin.org/Brain_region
        // .pop() returns the last element of the array (which is the name we need)
        function localName(uri) {
            return uri.split(/[\/#]/).pop();
        }

        // RJ to Cytoscape pipeline


        // 1. Store node types and relationships in empty map and empty array

        const nodeTypes = new Map();
        // To keep it flexible, we use MAP instead of an object (because we need numbers to not be converted to strings for success rates)
        
        const relationships = [];
        // Edges should be stored in arrays, otherwise we need a key for each edge  


        // 2. Process for every element of bindings, i.e. for each triple object

        // If type, edge is converted into value for node
        // If not a type, edge is put into relationship for later

        bindings.forEach(triple => {

            const s = triple.s.value;
            const p = triple.p.value;
            const o = triple.o.value;

            if (p === RDF_TYPE) {

                // Store the type of the subject
                if (!nodeTypes.has(s)) {
                    nodeTypes.set(s, []);}
                // .set() adds new key (subject) and value (type) to empty map if predicate is type (stores types of the nodes)
                // [] empty array for the classes of the node if it does not have one yet
                // only does this if map does not have node already (!.has(s))
                
                // Add the new type to the node's array
                nodeTypes.get(s).push(localName(o));
                // 
            } else {

                // Store the relationship between subject and object
                relationships.push({
                    source: s,
                    target: o,
                    predicate: p
                });

            }

        });




        // 3. Collect unique node IDs
    
        // Extracts ID (keys) from nodeTypes
        const nodeIDs = new Set(nodeTypes.keys());
        // Set is used because it does not allow for duplicates (and a node could have a type & a relationship)

        // Extracts unique IDs (sources or targets) by iterating over relationships
        relationships.forEach(rel => {
            nodeIDs.add(rel.source);
            nodeIDs.add(rel.target);
        });

        // 4. Convert nodes into Cytoscape format

        // Set of IDs is turned into array of objects, where .map() turns every element into an object 
        // And these objects are defined in a cytoscape friendly way

        const nodes = Array.from(nodeIDs).map(id => ({
            // Note: Cytoscape expects data for every element, that's why it needs to be there
            data: {
                id: id,
                label: localName(id),
                type: nodeTypes.get(id) || ["Entity"]  
                // If a node doesn't have a type it is an entity
                // Good for if I forget to add it in or something 
            }
        }));

        
        
        // 5. Convert relationships into Cytoscape edges
        // .map() takes element (rel) & index (nr provided by map)
        // only thing getting added here to objects (elements) are the labels and IDs

        const edges = relationships.map((rel, index) => ({
            data: {
                id: "edge-" + index,
                source: rel.source,
                target: rel.target,
                label: localName(rel.predicate)
            }
        }));

        // 6. Combine nodes and edges

        // Cytoscape requires all elements to be inside one aray, this is why we need the ... (spread syntax)
        // Takes out elements of array so we can put in another one, otherwise elements = [[array1], [array2]]
        // We need elements = [node1, node2, edge1, etc.]
        const elements = [...nodes, ...edges];

        console.log("The nodes in question:", nodes);
        console.log("The edges in question:", edges);
        console.log("All Cytoscape elements:", elements);

        // console.log(nodes[1]) 


        // 7. Create the Cytoscape graph
        const cy = cytoscape({
        
        
            container: document.getElementById("graph"),
            // Allows us to put graph in HTML under <div>, unsure if other tags could be used
            
            maxZoom: 1e80,
            zoom: 10 ,


            elements: elements, // array of objects (nodes and edges)


            // Applies style to different elements of graph
            style: [

                // Node styles

                {   // General node style
                    selector: "node", 
                    // Let's me select any type of element, note it does NOT refer to MY nodes array
                    // This is a specificy cytoscape function that let's me select specific elements

                    // for legenda or undefined nodes
                    style: {
                        "label": "data(label)",  // grabs label from data (the element object)
                        "text-valign" : "top",
                        "width" : 4,
                        "height" : 4,
                        "font-size" : 1.5
                    }
                },

                // Primary class is a region's structure 
                // Secondary class is it's PD-implication or DBS-target


                {   selector: "node[type.0 = 'Brain_area']", 
                    style: {
                        "label": "data(label)",

                        "width" : 10,
                        "height" : 10,
                        "shape": "octagon",
                        "background-color": "#b71515" , 
                        "border-style" : "solid",
                        "border-color" : "#121212",
                        "border-width" : 0.1,
                        
                        "text-valign" : "center",
                        "font-size": 1.5,
                    
                        "text-border-opacity": 1, 
                        "text-background-shape" : "rectangle",
                        "text-border-style" : "solid",

                        "text-background-opacity": 1, 
                        "text-background-color" : "#e9e5e5", 
                        "text-border-width" : 0.1,
                        "text-border-color" : "#121212",
                    }
                },

                {   selector: "node[type.0 = 'Brain_system']", 
                    style: {
                        "label": "data(label)",
                        
                        "width" : 7,
                        "height" : 7,
                        "shape": "round-hexagon",
                        "background-color": "#064380",
                        "border-style" : "solid",
                        "border-color" : "#121212",
                        "border-width" : 0.1,

                        "font-size": 1.5,
                        "text-valign" : "center",

                        "text-border-opacity": 1, 
                        "text-background-shape" : "rectangle",
                        "text-border-style" : "solid",

                        "text-background-opacity": 1, 
                        "text-background-color" : "#e9e5e5", 
                        "text-border-width" : 0.1,
                        "text-border-color" : "#121212",

                        
                    }
                },

                {   selector: "node[type.0 = 'Brain_structure']", 
                    style: {
                        "label": "data(label)",  
                        "text-valign" : "center",
                        "width" : 4,
                        "height" : 4,
                        "shape" : "square",
                        "background-color": "#8a0f67",
                        "border-style" : "solid",
                        "border-color" : "#121212",
                        "border-width" : 0.1,

                        "font-size": 1.4,
                        "text-valign" : "center",

                        "text-border-opacity": 1, 
                        "text-background-shape" : "rectangle",
                        "text-border-style" : "solid",

                        "text-background-opacity": 1, 
                        "text-background-color" : "#e9e5e5", 
                        "text-border-width" : 0.1,
                        "text-border-color" : "#121212",
                    }
                },
                
                {   selector: "node[type.0 = 'Cell_group']", 
                    style: {
                        "label": "data(label)",  
                        "width" : 3,
                        "height" : 3,
                        "shape" : "ellipse",
                        "background-color": "#22b515",
                         "border-style" : "solid",
                        "border-color" : "#121212",
                        "border-width" : 0.05,


                        "font-size" : 1,
                        "text-valign" : "center",
                        "text-border-opacity": 1, 
                        "text-background-shape" : "rectangle",
                        "text-border-style" : "solid",

                        "text-background-opacity": 1, 
                        "text-background-color" : "#e9e5e5", 
                        "text-border-width" : 0.02,
                        "text-border-color" : "#121212",


                    }
                },

                {   selector: "node[type.1 = 'PD_implication']", 
                    style: {
                        "shape" : "triangle",
                        "border-width" : 0.35
                        
                    }
                },
                
                {   selector: "node[type.1 = 'Target_DBS']", 
                    style: {
                        "shape" : "star",
                        "border-width" : 0.35
                        
                    }
                },

                // Legend styles
                {   selector: "node[label = 'Brain_area']", 
                    style: {
                        "shape" : "octagon",
                        "background-color": "#b71515" , 
                        "border-style" : "solid",
                        "border-color" : "#121212",
                        "border-width" : 0.1,

                    }
                },

                 {  selector: "node[label = 'Brain_system']", 
                    style: {
                        "shape" : "round-hexagon",
                        "background-color": "#064380",
                        "border-style" : "solid",
                        "border-color" : "#121212",
                        "border-width" : 0.1,

                    }
                },

                {  selector: "node[label = 'Brain_structure']", 
                    style: {
                        "shape" : "square",
                        "background-color": "#8a0f67",
                        "border-style" : "solid",
                        "border-color" : "#121212",
                        "border-width" : 0.1,

                    }
                },

                {  selector: "node[label = 'Cell_group']", 
                    style: {
                        "shape" : "ellipse",
                        "background-color": "#22b515",
                        "border-style" : "solid",
                        "border-color" : "#121212",
                        "border-width" : 0.1,

                    }
                },

                { selector: "node[label = 'PD_implication']",
                    style: {
                        "shape" : "triangle",
                        "border-style" : "solid",
                        "border-color" : "#121212",
                        "border-width" : 0.35,
                    }},

                { selector: "node[label = 'Target_DBS']",
                    style: {
                        "shape" : "star",
                        "border-style" : "solid",
                        "border-color" : "#121212",
                        "border-width" : 0.35

                        
                    }},
                
                //Edge legenda
                { selector: "node[type.0 = 'Property']",
                    style: {
                        "shape" : "rectangle",
                        "font-size": 1.2,
                        "width": 4,
                        "height": 2,
                    }},

                
                { selector: "node[label = 'Part_of_area']",
                    style: {
                        "background-color": "#b71515"
                    }},

                { selector: "node[label = 'Part_of_system']",
                    style: {
                        "background-color": "#064380"
                    }},
                
                { selector: "node[label = 'Part_of_structure']",
                    style: {
                        "background-color": "#8a0f67"
                    }},

                { selector: "node[label = 'output_long']",
                    style: {
                        "background-color": "#000000"
                    }},

                { selector: "node[label = 'output_medium']",
                    style: {
                        "background-color": "#53391a"
                    }},

                { selector: "node[label = 'output_short']",
                    style: {
                        "background-color": "#296b7f"
                    }},
                
                { selector: "node[label = 'output_very_short']",
                    style: {
                        "background-color": "#f8a025"
                    }},
                
                

                
                //Edge styles

                //General edge
                {   selector: "edge", 
                    style: {
                        "text-valign" : "center",
                        "width" : 0.5,
                        "height" : 3,
                        "font-size" : 2
                    }
                },

                //Hierarchical edges
                {    
                    selector: "edge[label = 'Part_of_area']",
                    style: {
                        // "label": "data(label)", // for turning ON/OFF label names
                        "width": 0.3,
                        "line-style": "dotted",
                        "line-color": "#b71515",
                        "target-arrow-shape": "none",
                        "curve-style": "haystack"
                    }
                },
                {    
                    selector: "edge[label = 'Part_of_system']",
                    style: {
                        // "label": "data(label)",
                        "width": 0.3,
                        "line-color": "#064380",
                        "line-style": "dotted",
                        "target-arrow-shape": "none",
                        "curve-style": "round-taxi"  // will bundle edges with round corners
                    }
                },

                {    
                    selector: "edge[label = 'Part_of_structure']",
                    style: {
                        // "label": "data(label)", 
                        "width": 0.3,
                        "line-color": "#8a0f67",
                        "line-style": "dotted",
                        "target-arrow-shape": "none",
                        "curve-style": "taxi"  // will bundle edges with right corners
                    }
                },

                {    
                    selector: "edge[label = 'Part_of_structure']",
                    style: {
                        // "label": "data(label)",
                        "width": 0.3,
                        "line-color": "#8a0f67",
                        "target-arrow-shape": "none",
                        "curve-style": "taxi" 
                    }
                }

                ,{    
                    selector: "edge[label = 'output_long']",
                    style: {
                        // "label": "data(label)", // for turning ON/OFF label names
                        "width": 0.25,
                        "line-color": "#000000",
                        "target-arrow-shape": "triangle",
                        "target-arrow-fill" : "filled",
                        "target-arrow-color": "#000000" ,
                        "arrow-scale" : 0.20,
                        "line-opacity" : 1,
                        "curve-style": "straight"  
                    }
                },
                {    
                    selector: "edge[label = 'output_medium']",
                    style: {
                        // "label": "data(label)", // for turning ON/OFF label names
                        "width": 0.2,
                        "line-color": "#53391a",
                        "target-arrow-shape": "triangle",
                        "target-arrow-fill" : "filled",
                        "target-arrow-color": "#53391a" ,
                        "target-arrow-width" : 2,
                        "arrow-scale" : 0.15,
                        "line-opacity" : 1,

                        "curve-style": "straight"  
                    }


                    
                },

                {    
                    selector: "edge[label = 'output_short']",
                    style: {
                        // "label": "data(label)", // for turning ON/OFF label names
                        "width": 0.15,
                        "line-color": "#296b7f",
                        "target-arrow-shape": "triangle",
                        "target-arrow-fill" : "filled",
                        "target-arrow-color": "#296b7f" ,
                        "target-arrow-width" : 2,
                        "arrow-scale" : 0.1,
                        "line-opacity" : 1,

                        "curve-style": "straight"  
                    }
                },


                {    
                    selector: "edge[label = 'output_very_short']",
                    style: {
                        // "label": "data(label)", // for turning ON/OFF label names
                        "width": 0.08,
                        "line-color": "#f8a025",
                        "target-arrow-shape": "triangle",
                        "target-arrow-fill" : "filled",
                        "target-arrow-width" : 2,
                        "target-arrow-color": "#f8a025" ,
                        "arrow-scale" : 0.08,
                        "line-opacity" : 1,

                        "curve-style": "straight"  
                    }
                }


               
            ],



            layout: {
                name: "preset",
                // name: "cose",
                // I have try to use the cose layout, because it assigns nodes automatically based on forces (making it easier for new users to add more nodes)
                // I cannot figure out parameters that make it visually clear sadly
                // A potential user can tweak the settings below, or they can manually move the nodes which is done below

                // Map of positions, {ID1: {x: ,y:}, ID2: {} etc.}
                positions:

                {

                //Cerebral cortex
                'https://en.wikipedia.org/wiki/Cerebral_cortex': {x:0, y:0},
                //Structures
                'https://en.wikipedia.org/wiki/Prefrontal_cortex' : {x: -20, y:-20},
                'https://en.wikipedia.org/wiki/Pre_supplementary_motor_area' : {x: -20, y:15},
                'https://en.wikipedia.org/wiki/Primary_motor_cortex' : {x: -20, y:0},
                'https://en.wikipedia.org/wiki/Premotor_cortex' : {x: -30, y:-10},
                'https://en.wikipedia.org/wiki/Parahippocampal_gyrus' : {x: 20, y:-50},
                'https://en.wikipedia.org/wiki/Insular_cortex' : {x: 30, y:30},

                
                //Basal forebrain
                'https://en.wikipedia.org/wiki/Basal_forebrain': {x: 0, y:50},
                //Structures
                'https://en.wikipedia.org/wiki/Nucleus_basalis' : {x: -10, y:55},
                'https://en.wikipedia.org/wiki/Nucleus_accumbens' : {x: 10, y:55},
                'https://en.wikipedia.org/wiki/Anterior_olfactory_nucleus' : {x: 15, y:60},

                //Hippocampal formation
                'https://en.wikipedia.org/wiki/Hippocampal_formation': {x:0, y: -50},
                //Structures
                'https://en.wikipedia.org/wiki/Hippocampus' : {x: 0, y:-90},
                'https://en.wikipedia.org/wiki/Entorhinal_cortex' : {x: 0, y:-70},
                'https://en.wikipedia.org/wiki/Dentate_gyrus' : {x: 20, y:-90},

                //Basal ganglia
                'https://en.wikipedia.org/wiki/Basal_ganglia': {x: 55, y:0},
                //Globus pallidus
                'https://en.wikipedia.org/wiki/Globus_pallidus': {x:60, y:-15},
                //Cell groups
                'https://en.wikipedia.org/wiki/Internal_globus_pallidus': {x:75, y:-15},
                'https://en.wikipedia.org/wiki/External_globus_pallidus': {x:75, y:-20},
                //Substantia nigra
                'https://en.wikipedia.org/wiki/Substantia_nigra': {x:80, y:0},
                //Cell groups
                'https://en.wikipedia.org/wiki/Pars_reticulata': {x:75, y:5},
                'https://en.wikipedia.org/wiki/Pars_compacta': {x:75, y:-5},
                //Striatum
                'https://en.wikipedia.org/wiki/Striatum': {x:80, y:15},
                //Cell groups
                'https://en.wikipedia.org/wiki/Caudate_nucleus': {x:90, y:20},
                'https://en.wikipedia.org/wiki/Putamen': {x:90, y:10},

                //Pons
                'https://en.wikipedia.org/wiki/Pons': {x:45, y:20},
                //Cell groups
                'https://en.wikipedia.org/wiki/Locus_ceruleus': {x:60, y:25},
                'https://en.wikipedia.org/wiki/Dorsal_raphe_nucleus': {x:60, y:15},
                'https://en.wikipedia.org/wiki/Pedunculopontine_nucleus': {x:60, y:30},
                'https://en.wikipedia.org/wiki/Pontine_nuclei': {x:65, y:20},
                //Subthalamic nucleus
                'https://en.wikipedia.org/wiki/Subthalamic_nucleus': {x:90, y:-10},
                
                //Thalamus
                'https://en.wikipedia.org/wiki/Thalamus': {x:70, y:-30},
                //Cell groups
                'https://en.wikipedia.org/wiki/Centromedian_nucleus': {x:90, y:-30},
                'https://en.wikipedia.org/wiki/Parafascicular_nucleus': {x:90, y:-35},
                'https://en.wikipedia.org/wiki/Ventral_nuclear_group': {x:90, y:-20},
                'https://en.wikipedia.org/wiki/Medial_dorsal_nucleus': {x:90, y:-25},


                //Hypothalamus
                'https://en.wikipedia.org/wiki/Hypothalamus': {x:60, y:40},
                //Cell groups
                'https://en.wikipedia.org/wiki/Lateral_hypothalamus': {x:60, y:50},
                'https://en.wikipedia.org/wiki/Supraoptic_nucleus': {x:70, y:40},
                'https://en.wikipedia.org/wiki/Paraventricular_nucleus': {x:70, y:50},

                //Amygdala
                'https://en.wikipedia.org/wiki/Amygdala': {x:65, y:-40},
                //Cell groups
                'https://en.wikipedia.org/wiki/Central_nucleus_of_the_amygdala': {x:80, y:-50},
                'https://en.wikipedia.org/wiki/Basolateral_amygdala': {x:80, y:-55},
                'https://en.wikipedia.org/wiki/Cortical_nucleus': {x:60, y:-55},
                
                //Cerebellum
                'https://en.wikipedia.org/wiki/Cerebellum': {x:80, y:30},

                //Legenda
                //Anatomical structures
                'https://DBS_namespace_penguin.org/Cell_group' : {x:-50, y:-20},
                'https://DBS_namespace_penguin.org/Brain_structure' : {x:-60, y:-20},
                'https://DBS_namespace_penguin.org/Brain_system' : {x:-70, y:-20},
                'https://DBS_namespace_penguin.org/Brain_area' : {x:-80, y:-20},
                'https://DBS_namespace_penguin.org/PD_implication' : {x:-60, y:-28},
                'https://DBS_namespace_penguin.org/Target_DBS' : {x:-50, y:-28},
                'https://DBS_namespace_penguin.org/Part_of_area' : {x:-80, y:-15},
                'https://DBS_namespace_penguin.org/Part_of_system' : {x:-70, y:-15},
                'https://DBS_namespace_penguin.org/Part_of_structure' : {x:-60, y:-15},
                'https://DBS_namespace_penguin.org/output_long' :{x:-80, y:-10},
                'https://DBS_namespace_penguin.org/output_long' :{x:-80, y:-10},
                'https://DBS_namespace_penguin.org/output_medium' :{x:-70, y:-10},
                'https://DBS_namespace_penguin.org/output_short' :{x:-60, y:-10},
                'https://DBS_namespace_penguin.org/output_very_short' :{x:-50, y:-10}
                },

                


                // These are all cose features
                componentSpacing: 50,
                gravity : 100, // stop nodes from going to far away
                
                nodeOverlap: 150, // power causing nodes not to overlap

                randomize : 'true',
                repulsion : function( node ){ return 2048; }, // Standard is 2048

                initialTemp: 100 ,// Equates to the degree of movement of nodes under constraints of the forces
                // Standard is 1000

                // Gives edges an ideal length based on their label
                 idealEdgeLength: function(edge) {
                    const relationship = edge.data("label");

                    if (relationship === "Cell_group_part_of") {
                        return 50;
                    }

                    
                    if (relationship === "edge[label = 'Structure_part_of']") {
                        return 80;
                    }
                    
                    if (relationship === "output_very_short") {
                        return 160;
                    }

                    if (relationship === "output_medium") {
                        return 500;
                    }
                    
                    if (relationship === "output_long") {
                        return 1000;
                    }


                    else {
                    
                    return 100} ; // Default for other relationships
                }



                // options:
                // null (all nodes at 0.0)
                // random
                // grid 
                // concentric (in concentric circles)
                // breadthfirst (in tree like shape)
                // cose (layout is balance of different forces, IdealEdgelength, noderepulsion, etc.)

            }
        });

        cy.filter('node[label = "output_general"]').remove()

        // Open the Wikipedia page when a node is clicked
        cy.on('tap', 'node', function(event) {

            // Get the clicked node
            const node = event.target;

            // Get its ID (which is the Wikipedia URL)
            const url = node.id();

            // Only open URLs that point to Wikipedia
            if (url.startsWith("https://en.wikipedia.org/wiki/")) {

                window.open(url, '_blank');

            }

        });
        
        
        // position() = get or set position of node
        // We put it outside the graph initialization so it is unaffected by forces


        /*
        // removes all connection property nodes (have now been added to legenda)
        cy.filter('node[type = "Property"]').remove()
        */


        // Legenda for cose (has to be init outside)
        // You use the below example for all of them
        /* cy.getElementById('https://DBS_namespace_penguin.org/Brain_structure').position({
            // x: 0,
            // y: 700,
        }) */



    });
    

