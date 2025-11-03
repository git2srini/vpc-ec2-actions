import * as aws from "@pulumi/aws";

// Create a new VPC
const vpc = new aws.ec2.Vpc("my-vpc", {
    cidrBlock: "10.0.0.0/16",
    enableDnsSupport: true,
    enableDnsHostnames: true,
    tags: { Name: "my-vpc" },
});

// Create Internet Gateway
const igw = new aws.ec2.InternetGateway("my-igw", {
    vpcId: vpc.id,
});

// Create a subnet
const subnet = new aws.ec2.Subnet("my-subnet", {
    vpcId: vpc.id,
    cidrBlock: "10.0.1.0/24",
    mapPublicIpOnLaunch: true,
    availabilityZone: "us-east-1a",
    tags: { Name: "my-subnet" },
});

// Route table and route
const routeTable = new aws.ec2.RouteTable("my-rt", {
    vpcId: vpc.id,
    routes: [{ cidrBlock: "0.0.0.0/0", gatewayId: igw.id }],
});
new aws.ec2.RouteTableAssociation("my-rta", {
    subnetId: subnet.id,
    routeTableId: routeTable.id,
});

// Security Group
const sg = new aws.ec2.SecurityGroup("my-sg", {
    vpcId: vpc.id,
    description: "Allow SSH and HTTP",
    ingress: [
        { protocol: "tcp", fromPort: 22, toPort: 22, cidrBlocks: ["0.0.0.0/0"] },
        { protocol: "tcp", fromPort: 80, toPort: 80, cidrBlocks: ["0.0.0.0/0"] },
    ],
    egress: [{ protocol: "-1", fromPort: 0, toPort: 0, cidrBlocks: ["0.0.0.0/0"] }],
});

// Latest Amazon Linux 2 AMI
const ami = aws.ec2.getAmi({
    mostRecent: true,
    owners: ["amazon"],
    filters: [{ name: "name", values: ["amzn2-ami-hvm-*-x86_64-gp2"] }],
});

// EC2 instance
const server = new aws.ec2.Instance("web-server", {
    ami: ami.then(a => a.id),
    instanceType: "t3.micro",
    subnetId: subnet.id,
    vpcSecurityGroupIds: [sg.id],
    associatePublicIpAddress: true,
    tags: { Name: "web-server" },
});

export const publicIp = server.publicIp;
export const publicDns = server.publicDns;
